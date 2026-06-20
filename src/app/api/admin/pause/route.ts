export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { isPaused, setPaused } from "@/lib/pause";

export async function GET(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const paused = await isPaused();
  return NextResponse.json({ paused });
}

export async function POST(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const body = await req.json().catch(() => ({}));
  const paused = body.paused === true;
  await setPaused(paused);
  return NextResponse.json({ paused });
}
