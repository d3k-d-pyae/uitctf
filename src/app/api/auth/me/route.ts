import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { verifySession } from "@/lib/jwt";
import { connectMongo } from "@/lib/mongodb";
import { User } from "@/models/User";
import { Team } from "@/models/Team";
import { Event } from "@/models/Event";

export async function GET(req: Request) {
  const ck = await cookies();
  const token = ck.get("ctf_token")?.value;

  if (!token) return NextResponse.json({ user: null });

  const session = verifySession(token);
  if (!session) return NextResponse.json({ user: null });

  await connectMongo();

  const dbUser = await User.findById(session.id).select("_id username email avatar role").lean();
  if (!dbUser) return NextResponse.json({ user: null });

  const url = new URL(req.url);
  const eventId = url.searchParams.get("eventId") || "";

  let team;
  if (eventId) {
    team = await Team.findOne({
      eventId: new mongoose.Types.ObjectId(eventId),
      members: new mongoose.Types.ObjectId(session.id),
    }).select("_id name").lean();
  } else {
    team = await Team.findOne({ members: new mongoose.Types.ObjectId(session.id) }).select("_id name").lean();
  }

  return NextResponse.json({
    user: {
      id: dbUser._id.toString(),
      username: dbUser.username,
      email: dbUser.email,
      avatar: dbUser.avatar || "",
      role: (dbUser as any).role || "user",
      teamId: team?._id?.toString() || "",
      teamName: team?.name || "",
    },
  });
}

export async function PATCH(req: Request) {
  const ck = await cookies();
  const token = ck.get("ctf_token")?.value;

  if (!token) return NextResponse.json({ error: "Not logged in." }, { status: 401 });

  const session = verifySession(token);
  if (!session) return NextResponse.json({ error: "Invalid session." }, { status: 401 });

  await connectMongo();

  const body = await req.json().catch(() => ({}));

  if (body.currentPassword || body.newPassword) {
    const currentPassword = String(body.currentPassword ?? "");
    const newPassword = String(body.newPassword ?? "");

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: "Both current and new password are required." }, { status: 400 });
    }
    if (newPassword.length < 6 || newPassword.length > 64) {
      return NextResponse.json({ error: "New password must be 6–64 characters." }, { status: 400 });
    }

    const dbUser = await User.findById(session.id).select("password").lean();
    if (!dbUser) return NextResponse.json({ error: "User not found." }, { status: 404 });

    const valid = await bcrypt.compare(currentPassword, String(dbUser.password));
    if (!valid) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 403 });
    }

    const hash = await bcrypt.hash(newPassword, 10);
    await User.findByIdAndUpdate(session.id, { $set: { password: hash } });

    return NextResponse.json({ ok: true, message: "Password updated." });
  }

  const username = String(body.username ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();

  const update: Record<string, string> = {};

  if (body.username !== undefined) {
    if (username.length < 3 || username.length > 32) {
      return NextResponse.json({ error: "Username must be 3–32 characters." }, { status: 400 });
    }
    const dup = await User.findOne({ username, _id: { $ne: session.id } }).select("_id").lean();
    if (dup) return NextResponse.json({ error: "Username already taken." }, { status: 409 });
    update.username = username;
  }

  if (body.email !== undefined) {
    if (!email.includes("@") || email.length > 80) {
      return NextResponse.json({ error: "Invalid email address." }, { status: 400 });
    }
    const dup = await User.findOne({ email, _id: { $ne: session.id } }).select("_id").lean();
    if (dup) return NextResponse.json({ error: "Email already taken." }, { status: 409 });
    update.email = email;
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  await User.findByIdAndUpdate(session.id, { $set: update });

  const updated = await User.findById(session.id).select("_id username email avatar role").lean();

  return NextResponse.json({
    user: {
      id: updated!._id.toString(),
      username: updated!.username,
      email: updated!.email,
      avatar: updated!.avatar || "",
      role: (updated as any).role || "user",
    },
  });
}
