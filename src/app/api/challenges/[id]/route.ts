export const runtime = "nodejs";

import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Challenge } from "@/models/Challenge";
import { getActiveEvent } from "@/lib/getActiveEvent";
import { isPaused } from "@/lib/pause";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> | { id: string } }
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

    // Accept ?eventId= from frontend; fall back to getActiveEvent()
    const qEventId = new URL(req.url).searchParams.get("eventId");
    let eventFilter: string | null = null;

    if (qEventId && mongoose.Types.ObjectId.isValid(qEventId)) {
      eventFilter = qEventId;
    } else {
      const activeEvent = await getActiveEvent().catch(() => null);
      if (activeEvent?._id) eventFilter = activeEvent._id.toString();
    }

    const query: any = { _id: id };
    if (eventFilter) query.eventId = eventFilter;

    const ch = await Challenge.findOne(query).select(
      "_id title category description points files startsAt endsAt eventId author"
    ).lean();

    if (!ch) {
      return NextResponse.json({ error: "Challenge not found." }, { status: 404 });
    }

    // ✅ schedule guard (only if you want to block outside window)
    // If you want practice to view ended challenges, DO NOT block here (only block submit route).
    // Comment out this block if you want always view.
    /*
    const now = new Date();
    if (now < ch.startsAt || now > ch.endsAt) {
      return NextResponse.json({ error: "Challenge not active yet." }, { status: 403 });
    }
    */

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
