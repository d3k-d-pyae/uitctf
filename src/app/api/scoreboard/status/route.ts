export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { isScoreboardHidden } from "@/lib/pause";

export async function GET() {
  const hidden = await isScoreboardHidden();
  return NextResponse.json({ hidden });
}
