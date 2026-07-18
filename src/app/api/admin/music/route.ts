export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { requireAdmin } from "@/lib/adminAuth";
import { connectMongo } from "@/lib/mongodb";
import { Music } from "@/models/Music";
import { getS3, getBucket } from "@/lib/s3";
import crypto from "crypto";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

export async function GET(req: Request) {
  try {
    const denied = requireAdmin(req);
    if (denied) return denied;

    await connectMongo();

    const tracks = await Music.find().sort({ createdAt: -1 }).lean();

    return NextResponse.json({
      tracks: tracks.map((t: any) => ({
        _id: t._id.toString(),
        title: t.title,
        fileUrl: t.fileUrl,
        filename: t.filename,
        size: t.size,
        isActive: t.isActive,
        createdAt: t.createdAt?.toISOString?.() || String(t.createdAt),
      })),
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Internal error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const denied = requireAdmin(req);
    if (denied) return denied;

    await connectMongo();

    const form = await req.formData();
    const title = String(form.get("title") || "").trim();
    const file = form.get("file") as File | null;

    if (!title) {
      return NextResponse.json({ error: "Title is required." }, { status: 400 });
    }

    if (!file || !file.name) {
      return NextResponse.json({ error: "File is required." }, { status: 400 });
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "File too large (max 50MB)." }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const key = `music/${crypto.randomUUID()}-${file.name}`;

    const s3 = getS3();
    const bucket = getBucket();
    if (!s3 || !bucket) {
      return NextResponse.json({ error: "Storage not configured" }, { status: 500 });
    }

    try {
      await s3.send(new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: file.type || "audio/mpeg",
      }));
    } catch (s3Err: any) {
      return NextResponse.json({
        error: `S3 upload failed: ${s3Err?.message || s3Err || "Unknown error"}`,
      }, { status: 502 });
    }

    const track = await Music.create({
      title,
      fileUrl: `/api/files/${key}`,
      filename: file.name,
      contentType: file.type || "audio/mpeg",
      size: file.size,
    });

    return NextResponse.json({
      ok: true,
      track: {
        _id: track._id.toString(),
        title: track.title,
        fileUrl: track.fileUrl,
        filename: track.filename,
        size: track.size,
        isActive: track.isActive,
        createdAt: track.createdAt?.toISOString?.() || String(track.createdAt),
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Internal error" }, { status: 500 });
  }
}
