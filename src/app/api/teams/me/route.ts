export const runtime = "nodejs";

import { NextResponse } from "next/server";
import mongoose from "mongoose";

import { connectMongo } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { getActiveOrNextEvent } from "@/lib/eventContext";
import { Team } from "@/models/Team";
import { Event } from "@/models/Event";

export async function GET(req: Request) {
  await connectMongo();

  const session = await getSession(req);
  if (!session?.id) {
    return NextResponse.json({ hasTeam: false }, { status: 401 });
  }

  if (session.role === "admin") {
    return NextResponse.json({ hasTeam: false, isAdmin: true });
  }

  const url = new URL(req.url);
  const eventIdFromQuery = url.searchParams.get("eventId") || "";

  let event;
  let mode: string;
  if (eventIdFromQuery) {
    event = await Event.findById(eventIdFromQuery).select("_id name").lean();
    if (!event) {
      return NextResponse.json({ hasTeam: false, mode: "none", event: null });
    }
    mode = "active";
  } else {
    const ctx = await getActiveOrNextEvent();
    event = ctx.event;
    mode = ctx.mode;
  }
  if (!event) {
    return NextResponse.json({ hasTeam: false, mode: "none", event: null });
  }

  const userId = new mongoose.Types.ObjectId(String(session.id));

  const team = await Team.findOne({
    eventId: event._id,
    members: userId,
  }).select("_id name inviteToken leaderId").lean();

  if (!team) {
    return NextResponse.json({
      hasTeam: false,
      mode,
      event: { id: String(event._id) },
    });
  }

  return NextResponse.json({
    hasTeam: true,
    mode,
    event: { id: String(event._id) },
    team: {
      id: String(team._id),
      name: team.name,
      inviteToken: team.inviteToken,
      leaderId: team.leaderId?.toString?.() || "",
      isLeader: String(team.leaderId) === String(session.id),
      eventName: event.name,
    },
  });
}

export async function PATCH(req: Request) {
  await connectMongo();

  const session = await getSession(req);
  if (!session?.id) {
    return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const eventIdFromBody = String(body.eventId ?? "").trim();

  let event;
  if (eventIdFromBody) {
    event = await Event.findById(eventIdFromBody).select("_id name").lean();
    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
  } else {
    const ctx = await getActiveOrNextEvent();
    event = ctx.event;
  }

  if (!event) {
    return NextResponse.json({ error: "No active event." }, { status: 409 });
  }

  const userId = new mongoose.Types.ObjectId(String(session.id));

  const team = await Team.findOne({
    eventId: event._id,
    members: userId,
  }).select("_id name leaderId");

  if (!team) {
    return NextResponse.json({ error: "You don't have a team." }, { status: 404 });
  }

  if (String(team.leaderId) !== String(session.id)) {
    return NextResponse.json({ error: "Only the team leader can rename." }, { status: 403 });
  }

  const name = String(body.name ?? "").trim();

  if (name.length < 3 || name.length > 32) {
    return NextResponse.json({ error: "Team name must be 3–32 characters." }, { status: 400 });
  }

  team.name = name;
  await team.save();

  return NextResponse.json({ ok: true, team: { id: String(team._id), name: team.name } });
}
