export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { Solve } from "@/models/Solve";
import { Event } from "@/models/Event";
import { Team } from "@/models/Team";

export async function GET(req: NextRequest) {
  await connectMongo();

  const qEventId = req.nextUrl.searchParams.get("eventId");

  let activeEvent;
  if (qEventId) {
    activeEvent = await Event.findById(qEventId)
      .select("_id name startsAt endsAt")
      .lean();
  } else {
    const now = new Date();
    activeEvent = await Event.findOne({
      startsAt: { $lte: now },
      endsAt: { $gte: now },
    })
      .sort({ startsAt: -1 })
      .select("_id name startsAt endsAt")
      .lean();
  }

  if (!activeEvent) {
    return NextResponse.json({
      active: false,
      event: null,
      individual: [],
      teams: [],
    });
  }

  const eventId = activeEvent._id;

  // ---------------- INDIVIDUAL (event only, excludes admin accounts) ----------------
  const individualRaw = await Solve.aggregate([
    { $match: { eventId } },
    {
      $group: {
        _id: "$userId",
        points: { $sum: "$points" },
        solves: { $sum: 1 },
        teamId: { $last: "$teamId" },
      },
    },
    { $sort: { points: -1, solves: -1 } },
    { $limit: 200 },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "user",
      },
    },
    { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
    { $match: { $or: [{ "user.role": { $ne: "admin" } }, { user: null }] } },
    {
      $lookup: {
        from: "teams",
        localField: "teamId",
        foreignField: "_id",
        as: "team",
      },
    },
    { $unwind: { path: "$team", preserveNullAndEmptyArrays: true } },
    {
      $project: {
        username: { $ifNull: ["$user.username", "Unknown"] },
        team: { $ifNull: ["$team.name", "-"] },
        points: 1,
        solves: 1,
      },
    },
  ]);

  const individual = individualRaw.map((row: any, idx: number) => ({
    rank: idx + 1, // ✅ FIX undefined
    username: row.username,
    team: row.team,
    points: row.points ?? 0,
    solves: row.solves ?? 0,
  }));

  // ---------------- TEAM (event only, includes 0-point teams) ----------------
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

  const pointsMap: Record<string, { points: number; solves: number; lastSolveAt: Date | null }> = {};
  for (const row of solveAgg) {
    pointsMap[String(row._id)] = { points: row.points, solves: row.solves, lastSolveAt: row.lastSolveAt ?? null };
  }

  const teams = allTeams
    .map((t) => {
      const stats = pointsMap[String(t._id)] || { points: 0, solves: 0, lastSolveAt: null };
      return {
        id: String(t._id),
        name: t.name,
        members: Array.isArray(t.members) ? t.members.length : 0,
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
    active: true,
    event: {
      id: activeEvent._id.toString(),
      name: activeEvent.name,
      startsAt: activeEvent.startsAt,
      endsAt: activeEvent.endsAt,
    },
    individual,
    teams: ranked,
  });
}
