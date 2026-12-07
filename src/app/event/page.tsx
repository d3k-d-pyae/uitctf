"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FaFlag } from "react-icons/fa";
import { fmtMyanmarFull } from "../components/myanmarTime";
import RegistrationModal from "../components/RegistrationModal";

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
  const [regIds, setRegIds] = useState<Set<string>>(new Set());
  const [registeringEvent, setRegisteringEvent] = useState<EventItem | null>(null);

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
        setRegIds(new Set<string>(reg.eventIds || []));
        setReady(true);
      })
      .catch(() => router.replace("/login"));
  }, [router]);

  if (!ready) return null;

  const isAdmin = me?.role === "admin";

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-black/70 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 ring-1 ring-white/10">
              <FaFlag className="h-5 w-5 text-[#077c8a]" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              <span className="text-[#077c8a]">Cyber</span>
              <span className="text-white">Arena</span>
            </span>
          </Link>

          <nav className="flex items-center gap-6">
            <Link href="/" className="text-sm font-semibold text-white/70 hover:text-white transition">
              Home
            </Link>
            <Link href="/profile" className="text-sm font-semibold text-white/70 hover:text-white transition">
              Profile
            </Link>
            <button
              onClick={logout}
              className="text-sm font-semibold text-white/70 hover:text-white transition"
            >
              Logout
            </button>
          </nav>
        </div>
      </header>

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
                const isRegistered = regIds.has(ev._id);
                return (
                  <div
                    key={ev._id}
                    className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 shadow-[0_0_0_1px_rgba(255,255,255,0.04)]"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="text-2xl font-bold text-white">{ev.name}</h3>
                        <p className="mt-1 text-sm text-white/50">
                          {fmtMyanmarFull(ev.startsAt)} — {fmtMyanmarFull(ev.endsAt)}
                        </p>
                      </div>
                      {isAdmin ? (
                        <div className="flex flex-wrap gap-3">
                          <Link
                            href={`/${ev._id}/challenges`}
                            className="rounded-xl bg-[#077c8a] px-6 py-3 text-sm font-semibold text-white hover:opacity-90 transition"
                          >
                            Go to Challenges →
                          </Link>
                          <Link
                            href={`/${ev._id}/scoreboard`}
                            className="rounded-xl border border-white/12 bg-white/5 px-6 py-3 text-sm font-semibold text-white/85 hover:bg-white/10 transition"
                          >
                            Scoreboard
                          </Link>
                          <Link
                            href={`/${ev._id}/teams`}
                            className="rounded-xl border border-white/12 bg-white/5 px-6 py-3 text-sm font-semibold text-white/85 hover:bg-white/10 transition"
                          >
                            Teams
                          </Link>
                        </div>
                      ) : isRegistered ? (
                        <div className="flex flex-wrap gap-3">
                          <Link
                            href={`/${ev._id}/profile`}
                            className="rounded-xl bg-[#077c8a] px-6 py-3 text-sm font-semibold text-white hover:opacity-90 transition"
                          >
                            My Team →
                          </Link>
                          <Link
                            href={`/${ev._id}/challenges`}
                            className="rounded-xl border border-white/12 bg-white/5 px-6 py-3 text-sm font-semibold text-white/85 hover:bg-white/10 transition"
                          >
                            Challenges
                          </Link>
                          <Link
                            href={`/${ev._id}/scoreboard`}
                            className="rounded-xl border border-white/12 bg-white/5 px-6 py-3 text-sm font-semibold text-white/85 hover:bg-white/10 transition"
                          >
                            Scoreboard
                          </Link>
                        </div>
                      ) : (
                        <button
                          onClick={() => setRegisteringEvent(ev)}
                          className="rounded-xl bg-[#077c8a] px-8 py-3 text-sm font-semibold text-white hover:opacity-90 transition"
                        >
                          Register for Event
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
              {upcoming.map((ev) => {
                const preRegistered = regIds.has(ev._id);
                return (
                  <div
                    key={ev._id}
                    className="rounded-3xl border border-white/10 bg-white/[0.04] p-8 shadow-[0_0_0_1px_rgba(255,255,255,0.04)]"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="text-2xl font-bold text-white">{ev.name}</h3>
                        <p className="mt-1 text-sm text-white/50">
                          {fmtMyanmarFull(ev.startsAt)} — {fmtMyanmarFull(ev.endsAt)}
                        </p>
                      </div>
                      {preRegistered ? (
                        <span className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-300">
                          Pre-registered
                        </span>
                      ) : (
                        <button
                          onClick={() => setRegisteringEvent(ev)}
                          className="rounded-xl border border-[#077c8a]/50 bg-[#077c8a]/10 px-6 py-2 text-sm font-semibold text-[#077c8a] hover:bg-[#077c8a]/20 transition"
                        >
                          Pre-register
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Registration Modal (also used for pre-register) */}
      {registeringEvent && (
        <RegistrationModal
          eventName={registeringEvent.name}
          eventId={registeringEvent._id}
          isUpcoming={upcoming.some((ev) => ev._id === registeringEvent._id)}
          onClose={() => setRegisteringEvent(null)}
        />
      )}
    </main>
  );
}
