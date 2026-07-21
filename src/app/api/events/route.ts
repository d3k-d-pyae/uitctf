export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { Event } from "@/models/Event";

export async function GET() {
  try {
    await connectMongo();

    const now = new Date();

    const events = await Event.find()
      .sort({ startsAt: -1 })
      .select("_id name startsAt endsAt")
      .lean();

    const running = events.filter(
      (e: any) => e.startsAt <= now && e.endsAt >= now
    );
    const upcoming = events.filter((e: any) => e.startsAt > now);

    return NextResponse.json({
      running: running.map((e: any) => ({
        _id: e._id.toString(),
        name: e.name,
        startsAt: e.startsAt,
        endsAt: e.endsAt,
      })),
      upcoming: upcoming.map((e: any) => ({
        _id: e._id.toString(),
        name: e.name,
        startsAt: e.startsAt,
        endsAt: e.endsAt,
      })),
    });
  } catch {
    return NextResponse.json({ running: [], upcoming: [] });
  }
}
