"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fmtMyanmarFull } from "../components/myanmarTime";
import EventNavbar from "../components/EventNavbar";
import Link from "next/link";

type EventItem = {
  _id: string;
  name: string;
  startsAt: string;
  endsAt: string;
};

export default function EventPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<any>(null);
  const [running, setRunning] = useState<EventItem[]>([]);
  const [upcoming, setUpcoming] = useState<EventItem[]>([]);
  const [registered, setRegistered] = useState(false);
  const [regLoading, setRegLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/events", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/events/register", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([auth, ev, reg]) => {
        if (!auth?.user) {
          router.replace("/login");
          return;
        }
        setMe(auth.user);
        setRunning(ev.running || []);
        setUpcoming(ev.upcoming || []);
        setRegistered(reg.registered);
        setReady(true);
      })
      .catch(() => router.replace("/login"));
  }, [router]);

  async function handleRegister(eventId: string) {
    setRegLoading(true);
    try {
      const res = await fetch("/api/events/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      const data = await res.json();
      if (data.registered) setRegistered(true);
    } catch {}
    setRegLoading(false);
  }

  if (!ready) return null;

  const isAdmin = me?.role === "admin";

  const showNav = registered || isAdmin;

  return (
    <main className="min-h-screen bg-black text-white">
      {showNav && <EventNavbar />}

      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            <span className="text-white">Events</span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-white/60">
            Join a running event or look forward to upcoming ones.
          </p>
        </div>

        {/* Running Events */}
        {running.length > 0 && (
          <div className="mt-12">
            <h2 className="text-2xl font-bold text-white">Running Now</h2>
            <div className="mt-4 space-y-4">
              {running.map((ev) => {
                const isRegistered = registered;
                return (
                  <div
                    key={ev._id}
                    className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 shadow-[0_0_0_1px_rgba(255,255,255,0.04)]"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="text-2xl font-bold text-white">{ev.name}</h3>
                        <p className="mt-1 text-sm text-white/50">
                          Ends {fmtMyanmarFull(ev.endsAt)}
                        </p>
                      </div>
                      {isAdmin ? (
                        <div className="flex flex-wrap gap-3">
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
                            Scoreboard
                          </Link>
                          <Link
                            href="/teams"
                            className="rounded-xl border border-white/12 bg-white/5 px-6 py-3 text-sm font-semibold text-white/85 hover:bg-white/10 transition"
                          >
                            Teams
                          </Link>
                        </div>
                      ) : isRegistered ? (
                        <div className="flex flex-wrap gap-3">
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
                            Scoreboard
                          </Link>
                          <Link
                            href="/teams"
                            className="rounded-xl border border-white/12 bg-white/5 px-6 py-3 text-sm font-semibold text-white/85 hover:bg-white/10 transition"
                          >
                            Teams
                          </Link>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleRegister(ev._id)}
                          disabled={regLoading}
                          className="rounded-xl bg-[#077c8a] px-8 py-3 text-sm font-semibold text-white hover:opacity-90 transition disabled:opacity-60"
                        >
                          {regLoading ? "Registering..." : "Register for Event"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {running.length === 0 && upcoming.length === 0 && (
          <div className="mt-16 text-center text-white/40">
            No events available.
          </div>
        )}

        {/* Upcoming Events */}
        {upcoming.length > 0 && (
          <div className="mt-12">
            <h2 className="text-2xl font-bold text-white">Upcoming</h2>
            <div className="mt-4 space-y-4">
              {upcoming.map((ev) => (
                <div
                  key={ev._id}
                  className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 shadow-[0_0_0_1px_rgba(255,255,255,0.04)]"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-2xl font-bold text-white">{ev.name}</h3>
                      <p className="mt-1 text-sm text-white/50">
                        Starts {fmtMyanmarFull(ev.startsAt)}
                      </p>
                    </div>
                    <span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/60">
                      Coming Soon
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
