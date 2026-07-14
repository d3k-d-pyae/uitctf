import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Registration is closed. Only admins can create users." },
    { status: 403 }
  );
}
