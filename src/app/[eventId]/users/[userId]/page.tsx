"use client";
import { fmtMyanmarFull } from "../../../components/myanmarTime";
import { Suspense, useEffect, useState, use } from "react";
import EventNavbar from "../../../components/EventNavbar";

type SolveRow = {
  challengeId: string;
  title: string;
  category: string;
  points: number;
  solvedAt: string;
};

export default function UserSolvesPage({ params }: { params: Promise<{ eventId: string; userId: string }> }) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-black text-white" />}>
      <UserSolvesContent params={params} />
    </Suspense>
  );
}

function UserSolvesContent({ params }: { params: Promise<{ eventId: string; userId: string }> }) {
  const { eventId, userId } = use(params);

  const [username, setUsername] = useState("");
  const [solves, setSolves] = useState<SolveRow[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      try {
        const qs = eventId ? `?eventId=${eventId}` : "";
        const res = await fetch(`/api/users/${userId}/solves${qs}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || "Failed");
        setUsername(data.user?.username ?? "Unknown");
        setSolves(data.solves ?? []);
      } catch (e: any) {
        setErr(e?.message || "Failed to load");
      }
    })();
  }, [userId, eventId]);

  return (
    <main className="min-h-screen bg-black text-white">
      <EventNavbar />

      <section className="mx-auto max-w-4xl px-6 py-12">
        <div className="text-center">
          <h1 className="text-3xl font-bold">
            <span className="text-[#077c8a]">{username}</span>
          </h1>
          <p className="mt-2 text-white/60">Solved challenges</p>
        </div>

        {err && (
          <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
            {err}
          </div>
        )}

        {!err && solves.length === 0 && (
          <div className="mx-auto mt-12 max-w-3xl text-center text-white/40">
            No solved challenges yet.
          </div>
        )}

        {solves.length > 0 && (
          <div className="mx-auto mt-10 max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]">
            <div className="grid grid-cols-4 items-center gap-4 border-b border-white/10 px-6 py-4 text-sm font-semibold tracking-wide text-white/55">
              <span className="col-span-2">Challenge</span>
              <span className="text-center">Points</span>
              <span className="text-right">Solved At</span>
            </div>

            {solves.map((s) => (
              <div
                key={s.challengeId}
                className="grid grid-cols-4 items-center gap-4 px-6 py-5 transition hover:bg-white/[0.04]"
              >
                <div className="col-span-2">
                  <div className="text-lg font-semibold text-white">{s.title}</div>
                  <div className="text-xs text-white/50">{s.category}</div>
                </div>
                <div className="text-center font-mono font-bold text-[#077c8a]">
                  {s.points}
                </div>
                <div className="text-right text-sm text-white/60">
                  {fmtMyanmarFull(s.solvedAt)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
