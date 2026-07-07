export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { Solve } from "@/models/Solve";
import { Event } from "@/models/Event";
import { Team } from "@/models/Team";

const COLORS = [
  "#e41a1c", "#377eb8", "#4daf4a", "#984ea3", "#ff7f00",
  "#a65628", "#f781bf", "#999999", "#66c2a5", "#fc8d62",
];

export async function GET() {
  await connectMongo();

  const now = new Date();

  const activeEvent = await Event.findOne({
    startsAt: { $lte: now },
    endsAt: { $gte: now },
  })
    .sort({ startsAt: -1 })
    .select("_id startsAt endsAt")
    .lean();

  if (!activeEvent) {
    return NextResponse.json({ teams: [] });
  }

  const eventId = activeEvent._id;

  // Get all solves sorted by time
  const solves = await Solve.find({ eventId })
    .select("teamId points createdAt")
    .sort({ createdAt: 1 })
    .lean();

  if (solves.length === 0) {
    return NextResponse.json({ teams: [] });
  }

  // Get team names
  const teamIds = [...new Set(solves.map((s) => String(s.teamId)))];
  const teamDocs = await Team.find({ _id: { $in: teamIds } })
    .select("name")
    .lean();
  const nameMap: Record<string, string> = {};
  for (const t of teamDocs) {
    nameMap[String(t._id)] = t.name;
  }

  // Build cumulative scores per team over time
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

  const nowMs = now.getTime();
  // Use 10 minutes before the first solve as the chart start time
  const firstSolveMs = new Date(solves[0].createdAt).getTime();
  const chartStartMs = firstSolveMs - 10 * 60 * 1000;

  // Rank teams by final score, take top 10
  const teamFinalScores = Object.entries(teamSolves).map(([tid, pts]) => ({
    tid,
    total: pts[pts.length - 1].points,
  }));
  teamFinalScores.sort((a, b) => b.total - a.total);
  const top10 = teamFinalScores.slice(0, 10);

  const teams = top10.map((entry, i) => {
    const data = teamSolves[entry.tid];
    // Prepend start point at score 0 (10 min before first solve)
    const fullData = [{ time: chartStartMs, points: 0 }, ...data];
    // Append current-time point at the team's current score
    fullData.push({ time: nowMs, points: entry.total });
    return {
      name: nameMap[entry.tid] || "Unknown",
      color: COLORS[i % COLORS.length],
      data: fullData,
    };
  });

  return NextResponse.json({
    startsAt: activeEvent.startsAt,
    endsAt: activeEvent.endsAt,
    teams,
  });
}
