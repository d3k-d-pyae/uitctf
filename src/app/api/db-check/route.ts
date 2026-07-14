import { NextResponse } from "next/server";
import { connectMongo } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/adminAuth";

export async function GET(req: Request) {
  try {
    const auth = requireAdmin(req);
    if (auth) return auth;
    await connectMongo();
    return NextResponse.json({ ok: true, message: "MongoDB connected" });
  } catch (e) {
    return NextResponse.json(
      { ok: false, message: "MongoDB connection failed" },
      { status: 500 }
    );
  }
}
