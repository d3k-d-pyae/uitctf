export const runtime = "nodejs";

import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectMongo } from "@/lib/mongodb";
import { User } from "@/models/User";
import { signSession } from "@/lib/jwt";

function isValidUitEmail(email: string) {
  return /^[^\s@]+@uit\.edu\.mm$/i.test(email);
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = String(body.username ?? "").trim();
    const email = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    if (!username || !email || !password) {
      return NextResponse.json(
        { error: "Username, email, and password are required." },
        { status: 400 }
      );
    }

    if (username.length < 3 || username.length > 24) {
      return NextResponse.json({ error: "Username must be 3–24 characters." }, { status: 400 });
    }

    if (!isValidUitEmail(email)) {
      return NextResponse.json({ error: "Only @uit.edu.mm emails are allowed." }, { status: 400 });
    }

    if (password.length < 8) {
      return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    }

    await connectMongo();

    const existing = await User.findOne({ $or: [{ email }, { username }] }).select("_id");
    if (existing) {
      return NextResponse.json({ error: "Username or email already exists." }, { status: 409 });
    }

    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({ username, email, password: hashed });

    const token = signSession({
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: "user",
    });

    const res = NextResponse.json(
      { ok: true, user: { id: user._id.toString(), username: user.username, email: user.email } },
      { status: 201 }
    );

    res.cookies.set("ctf_token", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch {
    return NextResponse.json({ error: "Server error. Please try again." }, { status: 500 });
  }
}
