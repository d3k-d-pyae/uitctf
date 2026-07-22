export const runtime = "nodejs";

import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Event } from "@/models/Event";
import { Solve } from "@/models/Solve";
import { User } from "@/models/User";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { userId } = await ctx.params;
    await connectMongo();

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
    }

    const user = await User.findById(userId).select("username").lean();
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const url = new URL(_req.url);
    const qEventId = url.searchParams.get("eventId") || "";

    let activeEvent;
    if (qEventId) {
      activeEvent = await Event.findById(qEventId).select("_id name").lean();
    } else {
      activeEvent = await Event.findOne({
        startsAt: { $lte: new Date() },
        endsAt: { $gte: new Date() },
      }).select("_id name").lean();
    }

    if (!activeEvent) {
      return NextResponse.json({
        user: { id: user._id.toString(), username: user.username },
        solves: [],
      });
    }

    const solves = await Solve.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId), eventId: activeEvent._id } },
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: "challenges",
          localField: "challengeId",
          foreignField: "_id",
          as: "challenge",
        },
      },
      { $unwind: { path: "$challenge", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          challengeId: { $toString: "$challengeId" },
          title: { $ifNull: ["$challenge.title", "Unknown"] },
          category: { $ifNull: ["$challenge.category", ""] },
          points: 1,
          solvedAt: "$createdAt",
        },
      },
    ]);

    return NextResponse.json({
      user: { id: user._id.toString(), username: user.username },
      solves,
      event: { id: activeEvent._id.toString(), name: activeEvent.name },
    });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
