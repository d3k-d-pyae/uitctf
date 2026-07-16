export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/adminAuth";
import { Announcement } from "@/models/Notification";

export async function POST(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  await connectMongo();

  const body = await req.json().catch(() => ({}));
  const title = String(body.title ?? "").trim();
  const message = String(body.message ?? "").trim();

  if (!title || !message) {
    return NextResponse.json({ error: "Title and message are required." }, { status: 400 });
  }

  await Announcement.create({ title, message });

  return NextResponse.json({ ok: true });
}

export async function GET(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  await connectMongo();

  const items = await Announcement.find({})
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return NextResponse.json({
    items: items.map((n: any) => ({
      _id: n._id.toString(),
      title: n.title,
      message: n.message,
      readCount: n.readBy?.length || 0,
      createdAt: n.createdAt,
    })),
  });
}
