export const runtime = "nodejs";

import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Announcement } from "@/models/Notification";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  await connectMongo();

  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }

  const userId = new mongoose.Types.ObjectId(session.id);

  const res = await Announcement.updateOne(
    { _id: new mongoose.Types.ObjectId(id), readBy: { $ne: userId } },
    { $addToSet: { readBy: userId } }
  );

  if (res.matchedCount === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
