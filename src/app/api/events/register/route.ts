export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Event } from "@/models/Event";
import { EventRegistration } from "@/models/EventRegistration";

export async function GET(req: NextRequest) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ registered: false, eventIds: [] });
    }

    await connectMongo();

    const now = new Date();
    const activeEvent = await Event.findOne({
      startsAt: { $lte: now },
      endsAt: { $gte: now },
    }).select("_id").lean();

    const allRegistrations = await EventRegistration.find({
      userId: session.id,
    }).select("eventId").lean();

    const eventIds = allRegistrations.map((r) => r.eventId.toString());

    const registeredForActive = activeEvent
      ? eventIds.some((id) => id === activeEvent._id.toString())
      : false;

    return NextResponse.json({
      registered: registeredForActive,
      active: !!activeEvent,
      activeEventId: activeEvent?._id?.toString() || null,
      eventIds,
    });
  } catch {
    return NextResponse.json({ registered: false, eventIds: [] });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    let eventId = body?.eventId;

    await connectMongo();

    if (!eventId) {
      const now = new Date();
      const activeEvent = await Event.findOne({
        startsAt: { $lte: now },
        endsAt: { $gte: now },
      }).select("_id").lean();
      if (!activeEvent) {
        return NextResponse.json({ error: "No active event." }, { status: 404 });
      }
      eventId = activeEvent._id;
    }

    const existing = await EventRegistration.findOne({
      userId: session.id,
      eventId,
    }).select("_id");

    if (existing) {
      return NextResponse.json({ registered: true, message: "Already registered." });
    }

    await EventRegistration.create({
      userId: session.id,
      eventId,
    });

    return NextResponse.json({ registered: true, message: "Registered for event." }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Server error." }, { status: 500 });
  }
}
