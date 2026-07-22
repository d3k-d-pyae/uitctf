export const runtime = "nodejs";

import { NextResponse } from "next/server";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import { connectMongo } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { getActiveOrNextEvent } from "@/lib/eventContext";
import { Team } from "@/models/Team";
import { Event } from "@/models/Event";

export async function POST(req: Request) {
  await connectMongo();

  const session = await getSession(req);
  if (!session?.id) {
    return NextResponse.json({ error: "Not logged in." }, { status: 401 });
  }
  if (session.role === "admin") {
    return NextResponse.json({ error: "Admin accounts cannot create or join teams." }, { status: 403 });
  }

  const body = await req.json().catch(() => ({}));
  const inviteToken = String(body.inviteToken ?? "").trim().toUpperCase();
  const name = String(body.name ?? "").trim();
  const password = String(body.password ?? "");
  const eventIdFromBody = String(body.eventId ?? "").trim();

  let event;
  let mode: string;
  if (eventIdFromBody) {
    event = await Event.findById(eventIdFromBody).select("_id name").lean();
    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }
    mode = "active";
  } else {
    const ctx = await getActiveOrNextEvent();
    event = ctx.event;
    mode = ctx.mode;
  }

  if (!event) {
    return NextResponse.json(
      { error: "No event exists. Admin must create an event first." },
      { status: 409 }
    );
  }

  const userId = new mongoose.Types.ObjectId(String(session.id));

  const already = await Team.findOne({
    eventId: event._id,
    members: userId,
  }).select("_id");

  if (already) {
    return NextResponse.json({ error: "You already have a team for this event." }, { status: 409 });
  }

  // invite token lookup
  if (inviteToken) {
    const team = await Team.findOne({
      eventId: event._id,
      inviteToken,
    }).select("_id name inviteToken");

    if (!team) {
      return NextResponse.json({ error: "Invalid invite token." }, { status: 404 });
    }

    await Team.updateOne({ _id: team._id }, { $addToSet: { members: userId } });

    return NextResponse.json({
      ok: true,
      mode,
      event: { id: String(event._id) },
      team: { id: String(team._id), name: team.name, inviteToken: team.inviteToken },
    });
  }

  // name + password lookup
  if (name && password) {
    if (name.length < 2 || name.length > 40) {
      return NextResponse.json({ error: "Team name must be 2–40 characters." }, { status: 400 });
    }
    if (password.length < 4 || password.length > 72) {
      return NextResponse.json({ error: "Invalid password." }, { status: 400 });
    }

    const team = await Team.findOne({
      eventId: event._id,
      name,
    }).select("_id name passwordHash inviteToken");

    if (!team) {
      return NextResponse.json({ error: "Team not found." }, { status: 404 });
    }

    if (!team.passwordHash) {
      return NextResponse.json({ error: "This team does not have a password set." }, { status: 400 });
    }

    const valid = await bcrypt.compare(password, team.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Incorrect team password." }, { status: 401 });
    }

    await Team.updateOne({ _id: team._id }, { $addToSet: { members: userId } });

    return NextResponse.json({
      ok: true,
      mode,
      event: { id: String(event._id) },
      team: { id: String(team._id), name: team.name, inviteToken: team.inviteToken },
    });
  }

  return NextResponse.json({ error: "Provide inviteToken, or team name and password." }, { status: 400 });
}
