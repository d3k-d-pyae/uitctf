export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { connectMongo } from "@/lib/mongodb";
import { Event } from "@/models/Event";
import { Challenge } from "@/models/Challenge";
import { Team } from "@/models/Team";
import { Solve } from "@/models/Solve";
import { PracticeSolve } from "@/models/PracticeSolve";
import mongoose from "mongoose";

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const { id } = await ctx.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid event id" }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  await connectMongo();

  const update: Record<string, any> = {};

  const name = String(body.name ?? "").trim();
  if (name) {
    if (name.length < 2 || name.length > 80) {
      return NextResponse.json({ error: "Event name must be 2–80 characters." }, { status: 400 });
    }
    update.name = name;
  }

  const startsAt = body.startsAt ? new Date(body.startsAt) : null;
  const endsAt = body.endsAt ? new Date(body.endsAt) : null;

  if (startsAt && !isNaN(startsAt.getTime())) update.startsAt = startsAt;
  if (endsAt && !isNaN(endsAt.getTime())) update.endsAt = endsAt;

  if (update.startsAt && update.endsAt && update.endsAt <= update.startsAt) {
    return NextResponse.json({ error: "End time must be after start time." }, { status: 400 });
  }

  if (body.attemptLimit !== undefined) {
    update.attemptLimit = Math.min(Math.max(Number(body.attemptLimit) || 10, 1), 100);
  }

  const updated = await Event.findByIdAndUpdate(id, update, { new: true });
  if (!updated) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    event: {
      _id: updated._id.toString(),
      name: updated.name,
      startsAt: updated.startsAt.toISOString(),
      endsAt: updated.endsAt.toISOString(),
      attemptLimit: updated.attemptLimit,
    },
  });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const { id } = await ctx.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid event id" }, { status: 400 });
  }

  await connectMongo();

  const event = await Event.findById(id).select("_id startsAt endsAt");
  if (!event) return NextResponse.json({ error: "Event not found" }, { status: 404 });

  // (optional) block deleting running event
  const now = new Date();
  if (now >= event.startsAt && now <= event.endsAt) {
    return NextResponse.json({ error: "Cannot delete an active event." }, { status: 409 });
  }

  // find challenges first (for cleaning practiceSolves optionally)
  const challenges = await Challenge.find({ eventId: event._id }).select("_id");
  const challengeIds = challenges.map((c) => c._id);

  // ✅ cascade deletes
  await Solve.deleteMany({ eventId: event._id });
  await Team.deleteMany({ eventId: event._id });
  await Challenge.deleteMany({ eventId: event._id });

  // optional: remove practice solves for those challenges
  if (challengeIds.length > 0) {
    await PracticeSolve.deleteMany({ challengeId: { $in: challengeIds } });
  }

  await Event.findByIdAndDelete(event._id);

  return NextResponse.json({ ok: true });
}
