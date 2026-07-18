export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Event } from "@/models/Event";
import { Challenge } from "@/models/Challenge";
import { PracticeSolve } from "@/models/PracticeSolve";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await connectMongo();

  const now = new Date();

  // ended events
  const endedEvents = await Event.find({ endsAt: { $lt: now } }).select("_id").lean();
  const endedIds = endedEvents.map((e: any) => e._id);

  if (endedIds.length === 0) return NextResponse.json({ challenges: [] });

  const challenges = await Challenge.find({
    eventId: { $in: endedIds },
  })
    .sort({ endsAt: -1, points: 1 })
    .select("_id title points category eventId endsAt author");

  const challengeIds = challenges.map((c: any) => c._id);
  const solved = await PracticeSolve.find({
    userId: session.id,
    challengeId: { $in: challengeIds },
  }).select("challengeId").lean();
  const solvedSet = new Set(solved.map((s: any) => String(s.challengeId)));

  return NextResponse.json({
    challenges: challenges.map((c: any) => ({
      _id: String(c._id),
      title: c.title,
      category: c.category,
      points: c.points,
      eventId: String(c.eventId),
      endsAt: c.endsAt,
      author: c.author,
      solved: solvedSet.has(String(c._id)),
    })),
  });
}
