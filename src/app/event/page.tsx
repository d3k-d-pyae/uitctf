"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import EventNavbar from "../components/EventNavbar";
import Link from "next/link";

export default function EventPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/challenges", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/events/register", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([me, data, reg]) => {
        if (!me?.user) {
          router.replace("/login");
          return;
        }
        if (me?.user?.role === "admin") {
          setIsAdmin(true);
          setReady(true);
          return;
        }
        if (!data.event) {
          router.replace("/practice");
        } else {
          setRegistered(reg.registered);
          setReady(true);
        }
      })
      .catch(() => router.replace("/login"));
  }, [router]);

  async function handleRegister() {
    setRegLoading(true);
    try {
      const res = await fetch("/api/events/register", { method: "POST" });
      const data = await res.json();
      if (data.registered) setRegistered(true);
    } catch {}
    setRegLoading(false);
  }

  if (!ready) return null;

  return (
    <main className="min-h-screen bg-black text-white">
      <EventNavbar />

      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-10 text-center shadow-[0_0_0_1px_rgba(255,255,255,0.04)]">
          <div className="mx-auto mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 ring-1 ring-white/10 text-2xl">
            🛡️
          </div>

          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            <span className="text-white">Learn.</span>{" "}
            <span className="text-[#077c8a]">Hack.</span>{" "}
            <span className="text-white">Compete.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-white/70">
            Practice challenges, compete with teams, climb the scoreboard, and learn security hands-on.
          </p>

          {!isAdmin && !registered ? (
            <div className="mt-9">
              <button
                onClick={handleRegister}
                disabled={regLoading}
                className="rounded-xl bg-[#077c8a] px-8 py-4 text-sm font-semibold text-white hover:opacity-90 transition disabled:opacity-60"
              >
                {regLoading ? "Registering..." : "Register for Event"}
              </button>
            </div>
          ) : (
            <div className="mt-9 flex flex-wrap justify-center gap-3">
              <Link
                href="/challenges"
                className="rounded-xl bg-[#077c8a] px-6 py-3 text-sm font-semibold text-white hover:opacity-90 transition"
              >
                Go to Challenges →
              </Link>
              <Link
                href="/scoreboard"
                className="rounded-xl border border-white/12 bg-white/5 px-6 py-3 text-sm font-semibold text-white/85 hover:bg-white/10 transition"
              >
                View Scoreboard
              </Link>
              <Link
                href="/teams"
                className="rounded-xl border border-white/12 bg-white/5 px-6 py-3 text-sm font-semibold text-white/85 hover:bg-white/10 transition"
              >
                View Teams
              </Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
