export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Team } from "@/models/Team";
import { User } from "@/models/User";
import { Event } from "@/models/Event";
import { Solve } from "@/models/Solve";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ teamId: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { teamId } = await ctx.params;
  await connectMongo();

  const team = await Team.findById(teamId)
    .select("_id name leaderId members eventId")
    .populate("members", "username")
    .lean();
  if (!team) return NextResponse.json({ error: "Team not found" }, { status: 404 });

  const url = new URL(_req.url);
  const qEventId = url.searchParams.get("eventId") || "";

  let activeEvent;
  if (qEventId) {
    activeEvent = await Event.findById(qEventId).select("_id").lean();
  } else {
    activeEvent = await Event.findById(team.eventId).select("_id").lean();
  }

  let totalPoints = 0;
  let totalSolves = 0;
  let rank: number | null = null;
  let memberPoints: Record<string, number> = {};
  if (activeEvent) {
    const pointRows = await Solve.aggregate([
      { $match: { eventId: activeEvent._id, teamId: team._id } },
      {
        $group: {
          _id: "$userId",
          points: { $sum: "$points" },
        },
      },
    ]);
    for (const row of pointRows) {
      memberPoints[String(row._id)] = row.points;
    }

    const solveStats = await Solve.aggregate([
      { $match: { eventId: activeEvent._id } },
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
    for (const row of solveStats) {
      statsMap[String(row._id)] = { points: row.points, solves: row.solves, lastSolveAt: row.lastSolveAt ?? null };
    }

    const allTeams = await Team.find({ eventId: activeEvent._id, deletedAt: null })
      .select("_id name")
      .lean();

    const teamIdStr = team._id.toString();
    const ranked = allTeams
      .map((t) => {
        const s = statsMap[String(t._id)] || { points: 0, solves: 0, lastSolveAt: null };
        return { id: String(t._id), name: (t as any).name || "", points: s.points, solves: s.solves, lastSolveAt: s.lastSolveAt };
      })
      .sort((a, b) => {
        if (a.points !== b.points) return b.points - a.points;
        const aTime = a.lastSolveAt ? new Date(a.lastSolveAt).getTime() : Infinity;
        const bTime = b.lastSolveAt ? new Date(b.lastSolveAt).getTime() : Infinity;
        if (aTime !== bTime) return aTime - bTime;
        return a.name.localeCompare(b.name);
      });

    for (let i = 0; i < ranked.length; i++) {
      if (ranked[i].id === teamIdStr) {
        rank = i + 1;
        totalPoints = ranked[i].points;
        totalSolves = ranked[i].solves;
        break;
      }
    }
  }

  const memberIds = (team.members || []).map((m: any) => m._id);
  const userDocs = await User.find({ _id: { $in: memberIds } })
    .select("_id role")
    .lean();
  const roleMap: Record<string, string> = {};
  for (const u of userDocs) {
    roleMap[String(u._id)] = (u as any).role || "user";
  }

  return NextResponse.json({
    team: {
      id: team._id.toString(),
      name: team.name,
      eventId: team.eventId?.toString() || activeEvent?._id?.toString() || "",
      ownerId: team.leaderId?.toString() || null,
      points: totalPoints,
      solves: totalSolves,
      rank,
      members: (team.members || []).map((m: any) => ({
        userId: String(m._id),
        username: String(m.username),
        role: roleMap[String(m._id)] || "user",
        points: memberPoints[String(m._id)] ?? 0,
      })),
    },
  });
}
