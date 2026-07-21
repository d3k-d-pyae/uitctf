export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Event } from "@/models/Event";
import { EventRegistration } from "@/models/EventRegistration";

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ registered: false });
    }

    await connectMongo();

    const now = new Date();
    const activeEvent = await Event.findOne({
      startsAt: { $lte: now },
      endsAt: { $gte: now },
    }).select("_id").lean();

    if (!activeEvent) {
      return NextResponse.json({ registered: false, active: false });
    }

    const existing = await EventRegistration.findOne({
      userId: session.id,
      eventId: activeEvent._id,
    }).select("_id");

    return NextResponse.json({ registered: !!existing, active: true });
  } catch {
    return NextResponse.json({ registered: false });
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
