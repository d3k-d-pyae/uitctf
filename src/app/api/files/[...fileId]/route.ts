export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { GetObjectCommand, HeadObjectCommand } from "@aws-sdk/client-s3";
import { getS3, getBucket } from "@/lib/s3";
import { connectMongo } from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";
import { Challenge } from "@/models/Challenge";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ fileId: string[] }> }
) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { fileId } = await ctx.params;
    if (!fileId || !fileId.length) {
      return NextResponse.json({ error: "Missing fileId" }, { status: 400 });
    }

    const key = fileId.join("/");

    const s3 = getS3();
    const bucket = getBucket();
    if (!s3 || !bucket) {
      return NextResponse.json({ error: "Storage not configured" }, { status: 500 });
    }

    let head;
    try {
      head = await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    } catch {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    await connectMongo();
    const ch = await Challenge.findOne({ "files.fileId": key }, { "files.$": 1 });
    const filename = ch?.files?.[0]?.filename || key.split("/").pop() || "file";
    const contentType = head.ContentType || "application/octet-stream";
    const contentLength = head.ContentLength;

    const obj = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const stream = obj.Body as ReadableStream | null;
    if (!stream) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const headers = new Headers();
    headers.set("Content-Type", contentType);
    const isAudio = contentType.startsWith("audio/");
    headers.set("Content-Disposition", isAudio ? `inline` : `attachment; filename="${filename}"`);
    if (typeof contentLength === "number") {
      headers.set("Content-Length", String(contentLength));
    }

    return new Response(stream as any, { headers });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Download failed" }, { status: 500 });
  }
}
