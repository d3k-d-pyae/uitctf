export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { Solve } from "@/models/Solve";
import { Event } from "@/models/Event";
import { Team } from "@/models/Team";

const COLORS = [
  "#e41a1c", "#377eb8", "#4daf4a", "#984ea3", "#ff7f00",
  "#a65628", "#f781bf", "#999999", "#66c2a5", "#fc8d62",
];

export async function GET(req: NextRequest) {
  await connectMongo();

  const now = new Date();
  const nowMs = now.getTime();

  const qEventId = req.nextUrl.searchParams.get("eventId");

  let activeEvent;
  if (qEventId) {
    activeEvent = await Event.findById(qEventId)
      .select("_id startsAt endsAt")
      .lean();
  } else {
    activeEvent = await Event.findOne({
      startsAt: { $lte: now },
      endsAt: { $gte: now },
    })
      .sort({ startsAt: -1 })
      .select("_id startsAt endsAt")
      .lean();
  }

  if (!activeEvent) {
    return NextResponse.json({ teams: [] });
  }

  const eventId = activeEvent._id;
  const eventStartMs = new Date(activeEvent.startsAt).getTime();

  // Get all teams
  const allTeams = await Team.find({})
    .select("name")
    .sort({ name: 1 })
    .lean();

  // Get all solves sorted by time
  const solves = await Solve.find({ eventId })
    .select("teamId points createdAt")
    .sort({ createdAt: 1 })
    .lean();

  // Build cumulative score per team
  const teamSolves: Record<string, { time: number; points: number }[]> = {};
  for (const solve of solves) {
    const tid = String(solve.teamId);
    if (!teamSolves[tid]) teamSolves[tid] = [];
    const prev = teamSolves[tid].length > 0
      ? teamSolves[tid][teamSolves[tid].length - 1].points
      : 0;
    teamSolves[tid].push({
      time: new Date(solve.createdAt).getTime(),
      points: prev + solve.points,
    });
  }

  // Chart start: 10 min before first solve, or event start if no solves
  let chartStartMs = eventStartMs;
  if (solves.length > 0) {
    const firstSolveMs = new Date(solves[0].createdAt).getTime();
    chartStartMs = firstSolveMs - 10 * 60 * 1000;
    if (chartStartMs < eventStartMs) chartStartMs = eventStartMs;
  }

  // Build team lines with final scores and lastSolveAt for tie-breaking
  const teamLines = allTeams.map((t) => {
    const tid = String(t._id);
    const data = teamSolves[tid] || [];
    const total = data.length > 0 ? data[data.length - 1].points : 0;
    const lastSolveAt = data.length > 0 ? data[data.length - 1].time : null;
    const fullData = [{ time: chartStartMs, points: 0 }, ...data];
    fullData.push({ time: nowMs, points: total });
    return { tid, name: t.name, total, lastSolveAt, data: fullData };
  });

  // Sort by score desc, then FCFS (earlier lastSolveAt wins), then name asc
  teamLines.sort((a, b) => {
    if (a.total !== b.total) return b.total - a.total;
    const aTime = a.lastSolveAt ?? Infinity;
    const bTime = b.lastSolveAt ?? Infinity;
    if (aTime !== bTime) return aTime - bTime;
    return a.name.localeCompare(b.name);
  });
  const top10 = teamLines.slice(0, 10);

  const teams = top10.map((entry, i) => ({
    name: entry.name,
    color: COLORS[i % COLORS.length],
    data: entry.data,
  }));

  return NextResponse.json({
    startsAt: activeEvent.startsAt,
    endsAt: activeEvent.endsAt,
    teams,
  });
}
