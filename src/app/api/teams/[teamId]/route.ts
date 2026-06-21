export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { Team } from "@/models/Team";
import { Event } from "@/models/Event";
import { Solve } from "@/models/Solve";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ teamId: string }> }
) {
  const { teamId } = await ctx.params;
  await connectMongo();

  const team = await Team.findById(teamId)
    .select("_id name leaderId members")
    .populate("members", "username")
    .lean();
  if (!team) return NextResponse.json({ error: "Team not found" }, { status: 404 });

  const now = new Date();
  const activeEvent = await Event.findOne({
    startsAt: { $lte: now },
    endsAt: { $gte: now },
  }).select("_id");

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
  }

  return NextResponse.json({
    team: {
      id: team._id.toString(),
      name: team.name,
      ownerId: team.leaderId?.toString() || null,
      members: (team.members || []).map((m: any) => ({
        userId: String(m._id),
        username: String(m.username),
        points: memberPoints[String(m._id)] ?? 0,
      })),
    },
  });
}
