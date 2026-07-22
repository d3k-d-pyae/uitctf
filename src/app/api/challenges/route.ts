export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Event } from "@/models/Event";
import { Team } from "@/models/Team";
import { Challenge } from "@/models/Challenge";
import { Solve } from "@/models/Solve";
import { isPaused } from "@/lib/pause";

export async function GET(req: NextRequest) {
  await connectMongo();

  if (await isPaused()) {
    return NextResponse.json({
      event: null,
      challenges: [],
      solvedIds: [],
      paused: true,
    });
  }

  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const qEventId = req.nextUrl.searchParams.get("eventId");

  let activeEvent;
  if (qEventId) {
    activeEvent = await Event.findById(qEventId).select("_id name startsAt endsAt").lean();
  } else {
    const now = new Date();
    activeEvent = await Event.findOne({
      startsAt: { $lte: now },
      endsAt: { $gte: now },
    }).select("_id name startsAt endsAt").lean();
  }

  if (!activeEvent) {
    return NextResponse.json({
      event: null,
      challenges: [],
      solvedIds: [],
    });
  }

  const isAdmin = session.role === "admin";

  let team = null;
  let solvedIds: string[] = [];

  if (!isAdmin) {
    team = await Team.findOne({
      eventId: activeEvent._id,
      members: new mongoose.Types.ObjectId(session.id),
    }).select("_id name").lean();

    if (!team) {
      return NextResponse.json({
        event: {
          _id: activeEvent._id.toString(),
          name: activeEvent.name,
          startsAt: activeEvent.startsAt,
          endsAt: activeEvent.endsAt,
        },
        needsTeam: true,
        challenges: [],
        solvedIds: [],
      });
    }

    const solves = await Solve.find({
      eventId: activeEvent._id,
      teamId: team._id,
    }).select("challengeId").lean();

    solvedIds = solves.map((s) => s.challengeId.toString());
  }

  const now = new Date();
  const challenges = await Challenge.find({
    eventId: activeEvent._id,
    startsAt: { $lte: now },
    endsAt: { $gte: now },
  })
    .sort({ points: 1, createdAt: 1 })
    .select("_id title points category startsAt endsAt author")
    .lean();

  const solveCounts = await Solve.aggregate([
    { $match: { eventId: activeEvent._id } },
    { $group: { _id: "$challengeId", count: { $sum: 1 } } },
  ]);
  const solveCountMap = new Map(
    solveCounts.map((sc) => [sc._id.toString(), sc.count])
  );

  return NextResponse.json({
    event: {
      _id: activeEvent._id.toString(),
      name: activeEvent.name,
      startsAt: activeEvent.startsAt,
      endsAt: activeEvent.endsAt,
    },
    ...(team ? { team: { _id: team._id.toString(), name: team.name } } : {}),
    challenges: challenges.map((c) => ({
      _id: c._id.toString(),
      title: c.title,
      points: c.points,
      category: c.category,
      author: c.author,
      startsAt: c.startsAt,
      endsAt: c.endsAt,
      solveCount: solveCountMap.get(c._id.toString()) || 0,
    })),
    solvedIds,
    paused: false,
  });
}
