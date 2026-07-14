import { NextResponse } from "next/server";
import { verifySession } from "@/lib/jwt";

export function requireAdmin(req: Request) {
  const expected = process.env.ADMIN_TOKEN;

  if (!expected) {
    return NextResponse.json(
      { error: "ADMIN_TOKEN is not set on server." },
      { status: 500 },
    );
  }

  // 1. Check x-admin-token header — if provided, ONLY the exact token is accepted
  const headerToken = req.headers.get("x-admin-token");
  if (headerToken) {
    if (headerToken === expected) return null;
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. No header token — check ctf_token cookie for admin session
  const cookieHeader = req.headers.get("cookie") || "";
  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((c) => {
      const [k, ...v] = c.trim().split("=");
      return [k, decodeURIComponent(v.join("="))];
    }),
  );
  const jwtToken = cookies["ctf_token"];
  if (jwtToken) {
    const session = verifySession(jwtToken);
    if (session?.role === "admin") return null;
  }

  // 3. No valid auth found
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
