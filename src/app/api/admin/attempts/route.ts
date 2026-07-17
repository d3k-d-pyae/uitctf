export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/adminAuth";
import { Attempt } from "@/models/Attempt";
import "@/models/User";
import "@/models/Team";
import "@/models/Challenge";

export async function GET(req: Request) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  await connectMongo();

  const { searchParams } = new URL(req.url);
  const challengeId = searchParams.get("challengeId");
  const teamId = searchParams.get("teamId");
  const limit = Math.min(Number(searchParams.get("limit")) || 50, 500);
  const page = Math.max(Number(searchParams.get("page")) || 1, 1);

  const match: Record<string, any> = {};
  if (challengeId) match.challengeId = challengeId;
  if (teamId) match.teamId = teamId;
  const correctParam = searchParams.get("correct");
  if (correctParam === "true") match.correct = true;
  else if (correctParam === "false") match.correct = false;

  const [attempts, total] = await Promise.all([
    Attempt.find(match)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("userId", "username")
      .populate("teamId", "name")
      .populate("challengeId", "title")
      .lean(),
    Attempt.countDocuments(match),
  ]);

  return NextResponse.json({
    attempts: attempts.map((a: any) => ({
      id: a._id.toString(),
      userId: a.userId?._id?.toString() || a.userId?.toString(),
      username: a.userId?.username || "Unknown",
      teamId: a.teamId?._id?.toString() || a.teamId?.toString(),
      teamName: a.teamId?.name || "Unknown",
      challengeId: a.challengeId?._id?.toString() || a.challengeId?.toString(),
      challengeTitle: a.challengeId?.title || "Unknown",
      flag: a.flag,
      correct: a.correct,
      createdAt: a.createdAt?.toISOString?.() || String(a.createdAt),
    })),
    total,
    page,
    pages: Math.ceil(total / limit),
  });
}
