export const runtime = "nodejs";

import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Announcement } from "@/models/Notification";

export async function GET() {
  await connectMongo();

  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = new mongoose.Types.ObjectId(session.id);

  const items = await Announcement.find({})
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  let unreadCount = 0;
  const notifications = items.map((n: any) => {
    const read = n.readBy?.some((id: any) => id.toString() === session.id) || false;
    if (!read) unreadCount++;
    return {
      _id: n._id.toString(),
      title: n.title,
      message: n.message,
      read,
      createdAt: n.createdAt,
    };
  });

  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH() {
  await connectMongo();

  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = new mongoose.Types.ObjectId(session.id);

  await Announcement.updateMany(
    { readBy: { $ne: userId } },
    { $addToSet: { readBy: userId } }
  );

  return NextResponse.json({ ok: true });
}
