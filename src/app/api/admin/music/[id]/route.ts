export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { requireAdmin } from "@/lib/adminAuth";
import { connectMongo } from "@/lib/mongodb";
import { Music } from "@/models/Music";
import { getS3, getBucket } from "@/lib/s3";
import mongoose from "mongoose";

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid id." }, { status: 400 });
  }

  await connectMongo();

  const body = await req.json().catch(() => ({}));

  if (body.isActive === true) {
    await Music.updateMany({}, { isActive: false });
    await Music.findByIdAndUpdate(id, { isActive: true });
  } else if (body.isActive === false) {
    await Music.findByIdAndUpdate(id, { isActive: false });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const { id } = await ctx.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid id." }, { status: 400 });
  }

  await connectMongo();

  const track = await Music.findById(id);
  if (!track) {
    return NextResponse.json({ error: "Track not found." }, { status: 404 });
  }

  const fileUrl: string = (track as any).fileUrl || "";
  const key = fileUrl.replace("/api/files/", "");

  if (key) {
    const s3 = getS3();
    const bucket = getBucket();
    if (s3 && bucket) {
      try {
        await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
      } catch {}
    }
  }

  await Music.findByIdAndDelete(id);

  return NextResponse.json({ ok: true });
}
