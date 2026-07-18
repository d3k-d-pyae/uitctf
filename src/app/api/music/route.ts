export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { Music } from "@/models/Music";

export async function GET() {
  try {
    await connectMongo();
  } catch {
    return NextResponse.json({ title: "", url: "", tracks: [] });
  }

  const uploaded = await Music.find().sort({ createdAt: -1 }).lean();
  const activeUploaded = uploaded.find((t: any) => t.isActive);

  const tracks = uploaded.map((t: any) => ({
    _id: t._id.toString(),
    title: t.title,
    url: t.fileUrl,
    isDefault: false,
  }));

  const active = activeUploaded
    ? { title: (activeUploaded as any).title, url: (activeUploaded as any).fileUrl }
    : { title: "", url: "" };

  return NextResponse.json({
    title: active.title,
    url: active.url,
    tracks,
  });
}
