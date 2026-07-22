"use client";

import { Suspense, useEffect, useState, use } from "react";
import Link from "next/link";
import EventNavbar from "../../../components/EventNavbar";

type MemberDetail = {
  userId: string;
  username: string;
  role: string;
  points: number;
};

type TeamDetail = {
  id: string;
  name: string;
  eventId: string;
  points: number;
  solves: number;
  rank: number | null;
  members: MemberDetail[];
  ownerId?: string;
};

export default function TeamDetailPage({ params }: { params: Promise<{ eventId: string; teamId: string }> }) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-black text-white" />}>
      <TeamDetailContent params={params} />
    </Suspense>
  );
}

function TeamDetailContent({ params }: { params: Promise<{ eventId: string; teamId: string }> }) {
  const { eventId, teamId } = use(params);
  const [team, setTeam] = useState<TeamDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    setErr(null);
    try {
      const qs = eventId ? `?eventId=${eventId}` : "";
      const res = await fetch(`/api/teams/${teamId}${qs}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to load team");

      setTeam(data.team);
    } catch (e: any) {
      setErr(e?.message || "Failed to load team");
    }
  }

  useEffect(() => {
    if (teamId) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [teamId, eventId]);

  return (
    <main className="min-h-screen bg-black text-white">
      <EventNavbar />

      <section className="mx-auto max-w-5xl px-6 py-12">
        <div className="text-center">
          <h1 className="text-3xl font-bold">
            <span className="text-white">Team Info</span>
          </h1>
          <p className="mt-2 text-2xl font-bold text-[#077c8a]">
            {team ? team.name : "Loading team..."}
          </p>
        </div>

        {err && (
          <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
            {err}
          </div>
        )}

        {team && (
          <>
            <div className="mx-auto mt-10 grid max-w-3xl grid-cols-3 gap-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-5 text-center">
                <div className="text-2xl font-bold text-[#077c8a]">
                  {team.rank ? `#${team.rank}` : "—"}
                </div>
                <div className="mt-1 text-xs font-semibold tracking-wide text-white/55">RANK</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-5 text-center">
                <div className="text-2xl font-bold text-white">{team.points}</div>
                <div className="mt-1 text-xs font-semibold tracking-wide text-white/55">POINTS</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-5 text-center">
                <div className="text-2xl font-bold text-white">{team.solves}</div>
                <div className="mt-1 text-xs font-semibold tracking-wide text-white/55">SOLVES</div>
              </div>
            </div>

            <div className="mx-auto mt-8 max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]">
              <div className="border-b border-white/10 px-6 py-4 text-sm font-semibold tracking-wide text-white/55">
              <div className="grid grid-cols-3 items-center">
                <span>MEMBERS ({team.members.length})</span>
                <span className="text-center">ROLE</span>
                <span className="text-right text-xs font-normal text-white/40">POINTS</span>
              </div>
            </div>

            {team.members.map((m) => (
              <div
                key={m.userId}
                className="grid grid-cols-3 items-center px-6 py-5 transition hover:bg-white/[0.04]"
              >
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                    👤
                  </span>
                  <Link
                    href={`/${eventId}/users/${m.userId}`}
                    className="text-lg font-semibold text-white hover:text-[#077c8a] transition"
                  >
                    {m.username}
                  </Link>
                </div>

                <div className="text-center">
                  {m.role === "admin" ? (
                    <span className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-300">
                      Admin
                    </span>
                  ) : team.ownerId && m.userId === team.ownerId ? (
                    <span className="rounded-xl border border-[#077c8a]/30 bg-[#077c8a]/10 px-3 py-1 text-xs font-semibold text-white/90">
                      Leader
                    </span>
                  ) : (
                    <span className="rounded-lg px-3 py-1 text-xs text-white/60">Member</span>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-sm font-mono text-[#077c8a] font-bold">{m.points} pts</span>
                </div>
              </div>
            ))}
          </div>
          </>
        )}
      </section>
    </main>
  );
}
