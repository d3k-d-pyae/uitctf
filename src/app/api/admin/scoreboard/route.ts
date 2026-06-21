export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminAuth";
import { isScoreboardHidden, setScoreboardHidden } from "@/lib/pause";

export async function GET(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const hidden = await isScoreboardHidden();
  return NextResponse.json({ hidden });
}

export async function POST(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const body = await req.json().catch(() => ({}));
  const hidden = body.hidden === true;
  await setScoreboardHidden(hidden);
  return NextResponse.json({ hidden });
}
