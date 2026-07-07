import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectMongo } from "@/lib/mongodb";
import { User } from "@/models/User";
import { signSession } from "@/lib/jwt";
import { checkRateLimit } from "@/lib/rateLimit";

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
      || req.headers.get("x-real-ip")
      || "unknown";
    if (!checkRateLimit(ip, 3, 60_000)) {
      return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
    }

    const body = await req.json();
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");

    const invalidMsg = { error: "Username or password is incorrect" };

    if (!username || !password) return NextResponse.json(invalidMsg, { status: 401 });

    await connectMongo();

    const user = await User.findOne({ username }).select("_id username email password role").lean();
    if (!user) return NextResponse.json(invalidMsg, { status: 401 });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return NextResponse.json(invalidMsg, { status: 401 });

    const token = signSession({
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: (user as any).role || "user",
    });

    const res = NextResponse.json(
      { ok: true, user: { id: user._id.toString(), username: user.username, email: user.email } },
      { status: 200 }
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
