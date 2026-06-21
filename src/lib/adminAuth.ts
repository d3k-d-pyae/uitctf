import { NextResponse } from "next/server";
import { verifySession } from "@/lib/jwt";

export function requireAdmin(req: Request) {
  // 1. Check x-admin-token header (legacy / client-side admin pages)
  const headerToken = req.headers.get("x-admin-token");
  const expected = process.env.ADMIN_TOKEN;

  if (headerToken && expected && headerToken === expected) {
    return null;
  }

  // 2. Check ctf_token cookie for admin role (admin account login)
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
  if (!expected) {
    return NextResponse.json(
      { error: "ADMIN_TOKEN is not set on server." },
      { status: 500 },
    );
  }

  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
