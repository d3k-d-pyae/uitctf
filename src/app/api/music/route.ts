export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { Music } from "@/models/Music";

export async function GET() {
  try {
    await connectMongo();
  } catch {
    const defaultTrack = {
      title: "Victory — Two Steps From Hell",
      url: "/sounds/Theme/Victory_Two-Steps-From-Hell.mp3",
      isDefault: true,
    };
    return NextResponse.json({ title: defaultTrack.title, url: defaultTrack.url, tracks: [defaultTrack] });
  }

  const uploaded = await Music.find().sort({ createdAt: -1 }).lean();
  const activeUploaded = uploaded.find((t: any) => t.isActive);

  const defaultTrack = {
    title: "Victory — Two Steps From Hell",
    url: "/sounds/Theme/Victory_Two-Steps-From-Hell.mp3",
    isDefault: true,
  };

  const tracks = [
    defaultTrack,
    ...uploaded.map((t: any) => ({
      _id: t._id.toString(),
      title: t.title,
      url: t.fileUrl,
      isDefault: false,
    })),
  ];

  const active = activeUploaded
    ? { title: (activeUploaded as any).title, url: (activeUploaded as any).fileUrl }
    : defaultTrack;

  return NextResponse.json({
    title: active.title,
    url: active.url,
    tracks,
  });
}
