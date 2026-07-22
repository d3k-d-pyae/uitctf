export const runtime = "nodejs";

import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Solve } from "@/models/Solve";
import { Event } from "@/models/Event";
import { getActiveEvent } from "@/lib/getActiveEvent";
import { isPaused } from "@/lib/pause";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (await isPaused()) {
      return NextResponse.json({ error: "CTF is paused." }, { status: 403 });
    }

    const params = await Promise.resolve(ctx.params);
    const id = params?.id;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid challenge id" }, { status: 400 });
    }

    await connectMongo();

    const qEventId = new URL(req.url).searchParams.get("eventId");
    let eventFilter: any;
    if (qEventId && mongoose.Types.ObjectId.isValid(qEventId)) {
      eventFilter = { _id: qEventId };
    } else {
      const activeEvent = await getActiveEvent().catch(() => null);
      if (!activeEvent?._id) {
        return NextResponse.json({ error: "No active event." }, { status: 404 });
      }
      eventFilter = { _id: activeEvent._id };
    }

    const eventDoc = await Event.findOne(eventFilter).select("_id").lean();
    if (!eventDoc?._id) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    const solves = await Solve.find({
      challengeId: new mongoose.Types.ObjectId(id),
      eventId: eventDoc._id,
    })
      .populate("userId", "username")
      .populate("teamId", "name")
      .sort({ createdAt: -1 })
      .lean();

    const data = solves.map((s: any) => ({
      userId: s.userId?._id?.toString() || null,
      username: s.userId?.username || "Unknown",
      teamId: s.teamId?._id?.toString() || null,
      teamName: s.teamId?.name || "Unknown",
      solvedAt: s.createdAt,
    }));

    return NextResponse.json({ count: data.length, solves: data });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed" }, { status: 500 });
  }
}
