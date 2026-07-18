export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { requireAdmin } from "@/lib/adminAuth";
import { connectMongo } from "@/lib/mongodb";
import { Challenge } from "@/models/Challenge";
import { getS3, getBucket } from "@/lib/s3";

export async function DELETE(
  req: Request,
  ctx: { params: Promise<{ id: string; fileId: string[] }> }
) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const { id, fileId } = await ctx.params;

  if (!Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid challenge id." }, { status: 400 });
  }

  await connectMongo();

  const ch = await Challenge.findById(id);
  if (!ch) return NextResponse.json({ error: "Challenge not found" }, { status: 404 });

  const key = fileId.join("/");

  const before = ch.files?.length || 0;
  ch.files = (ch.files || []).filter((f: any) => String(f.fileId) !== String(key));
  const after = ch.files.length;

  if (before === after) {
    return NextResponse.json({ error: "File not found in this challenge." }, { status: 404 });
  }

  const s3 = getS3();
  const bucket = getBucket();
  if (s3 && bucket) {
    try {
      await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    } catch {}
  }

  await ch.save();

  return NextResponse.json({ ok: true });
}
