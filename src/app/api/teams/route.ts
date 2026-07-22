export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Solve } from "@/models/Solve";
import { Event } from "@/models/Event";
import { Team } from "@/models/Team";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await connectMongo();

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
    return NextResponse.json({ event: null, teams: [] });
  }

  const eventId = activeEvent._id;

  const allTeams = await Team.find({ eventId, deletedAt: null })
    .select("_id name members")
    .lean();

  const solveAgg = await Solve.aggregate([
    { $match: { eventId } },
    {
      $group: {
        _id: "$teamId",
        points: { $sum: "$points" },
        solves: { $sum: 1 },
        lastSolveAt: { $max: "$createdAt" },
      },
    },
  ]);

  const statsMap: Record<string, { points: number; solves: number; lastSolveAt: Date | null }> = {};
  for (const row of solveAgg) {
    statsMap[String(row._id)] = {
      points: row.points,
      solves: row.solves,
      lastSolveAt: row.lastSolveAt ?? null,
    };
  }

  const teams = allTeams
    .map((t) => {
      const stats = statsMap[String(t._id)] || { points: 0, solves: 0, lastSolveAt: null };
      return {
        _id: t._id.toString(),
        name: t.name,
        membersCount: Array.isArray(t.members) ? t.members.length : 0,
        points: stats.points,
        solves: stats.solves,
        lastSolveAt: stats.lastSolveAt,
      };
    })
    .sort((a, b) => {
      if (a.points !== b.points) return b.points - a.points;
      const aTime = a.lastSolveAt ? new Date(a.lastSolveAt).getTime() : Infinity;
      const bTime = b.lastSolveAt ? new Date(b.lastSolveAt).getTime() : Infinity;
      if (aTime !== bTime) return aTime - bTime;
      return a.name.localeCompare(b.name);
    });

  const ranked = teams.map((t, i) => ({ rank: i + 1, ...t }));

  return NextResponse.json({
    event: {
      _id: activeEvent._id.toString(),
      name: activeEvent.name,
      startsAt: activeEvent.startsAt,
      endsAt: activeEvent.endsAt,
    },
    teams: ranked,
  });
}
