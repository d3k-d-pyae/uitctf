export const runtime = "nodejs";

import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Challenge } from "@/models/Challenge";
import { Event } from "@/models/Event";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await ctx.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid challenge id" }, { status: 400 });
    }

    await connectMongo();

    const now = new Date();

    // Only allow viewing challenges from ended events
    const endedEvents = await Event.find({ endsAt: { $lt: now } }).select("_id").lean();
    const endedIds = endedEvents.map((e: any) => e._id);
    if (endedIds.length === 0) {
      return NextResponse.json({ error: "No practice challenges available." }, { status: 404 });
    }

    const ch = await Challenge.findOne({
      _id: id,
      eventId: { $in: endedIds },
    }).select(
      "_id title category description points files startsAt endsAt eventId author"
    ).lean();

    if (!ch) {
      return NextResponse.json({ error: "Challenge not found." }, { status: 404 });
    }

    return NextResponse.json({
      challenge: {
        _id: ch._id.toString(),
        title: ch.title,
        category: ch.category,
        description: ch.description,
        points: ch.points,
        author: ch.author,
        startsAt: ch.startsAt,
        endsAt: ch.endsAt,
        eventId: ch.eventId?.toString?.() ?? null,
        files: (ch.files ?? []).map((f: any) => ({
          fileId: String(f.fileId),
          filename: String(f.filename),
          contentType: String(f.contentType ?? "application/octet-stream"),
          size: Number(f.size ?? 0),
        })),
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Failed" }, { status: 500 });
  }
}
