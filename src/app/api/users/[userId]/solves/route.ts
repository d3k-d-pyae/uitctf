export const runtime = "nodejs";

import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectMongo } from "@/lib/mongodb";
import { Event } from "@/models/Event";
import { Solve } from "@/models/Solve";
import { User } from "@/models/User";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ userId: string }> }
) {
  const { userId } = await ctx.params;
  await connectMongo();

  if (!mongoose.Types.ObjectId.isValid(userId)) {
    return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
  }

  const user = await User.findById(userId).select("username").lean();
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const now = new Date();
  const activeEvent = await Event.findOne({
    startsAt: { $lte: now },
    endsAt: { $gte: now },
  }).select("_id name").lean();

  if (!activeEvent) {
    return NextResponse.json({
      user: { id: user._id.toString(), username: user.username },
      solves: [],
    });
  }

  const solves = await Solve.find({
    userId,
    eventId: activeEvent._id,
  })
    .sort({ createdAt: -1 })
    .populate("challengeId", "title points category")
    .lean();

  return NextResponse.json({
    user: { id: user._id.toString(), username: user.username },
    solves: solves.map((s) => ({
      challengeId: s.challengeId?._id?.toString() ?? null,
      title: (s.challengeId as any)?.title ?? "Unknown",
      category: (s.challengeId as any)?.category ?? "",
      points: s.points,
      solvedAt: s.createdAt,
    })),
    event: { id: activeEvent._id.toString(), name: activeEvent.name },
  });
}
