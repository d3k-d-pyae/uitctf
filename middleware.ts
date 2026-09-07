import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED = [
  "/event",
  "/challenges",
  "/teams",
  "/scoreboard",
  "/notifications",
  "/profile",
  "/admin",
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // welcome hints on landing page
  if (pathname === "/") {
    const res = NextResponse.next();
    res.cookies.set("hint", "part 3: _w3lc0m3_70_", {
      path: "/",
      sameSite: "lax",
    });
    res.headers.set("X-Final", "c7f}");
    return res;
  }

  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (!isProtected) return NextResponse.next();

  const token = req.cookies.get("ctf_token")?.value;

  // not logged in → go login
  if (!token) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/event/:path*", "/challenges/:path*", "/teams/:path*", "/scoreboard/:path*", "/notifications/:path*", "/profile/:path*", "/admin/:path*"],
};
