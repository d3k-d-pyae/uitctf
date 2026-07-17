import { cookies } from "next/headers";
import { verifySession } from "@/lib/jwt";

export type SessionUser = {
  id: string;
  email?: string;
  role?: "user" | "admin";
};

export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get("ctf_token")?.value;
  if (!token) return null;

  const session = verifySession(token);
  if (!session?.id) return null;

  return {
    id: String(session.id),
    email: session.email ? String(session.email) : undefined,
    role: session.role,
  };
}
