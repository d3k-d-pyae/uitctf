import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySession } from "@/lib/jwt";
import { connectMongo } from "@/lib/mongodb";
import { User } from "@/models/User";
import AdminShell from "../components/AdminShell";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const ck = await cookies();
  const token = ck.get("ctf_token")?.value;

  if (!token) redirect("/login?next=/admin");

  const session = verifySession(token);
  if (!session) redirect("/login?next=/admin");

  await connectMongo();
  const user = await User.findById(session.id).select("role");

  if (!user || user.role !== "admin") redirect("/login?next=/admin");

  return <AdminShell>{children}</AdminShell>;
}
