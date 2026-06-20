"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import EventNavbar from "../../components/EventNavbar";

type MemberDetail = {
  userId: string;
  username: string;
  points: number;
};

type TeamDetail = {
  id: string;
  name: string;
  members: MemberDetail[];
  ownerId?: string;
};

export default function TeamDetailPage() {
  const params = useParams<{ teamId: string }>();
  const teamId = params?.teamId;
  const [showPoints, setShowPoints] = useState(false);

  const [team, setTeam] = useState<TeamDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setShowPoints(window.location.search.includes("from=scoreboard"));
  }, []);

  async function load() {
    setErr(null);
    try {
      const res = await fetch(`/api/teams/${teamId}`, { cache: "no-store" });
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
  }, [teamId]);

  return (
    <main className="min-h-screen bg-black text-white">
      <EventNavbar />

      <section className="mx-auto max-w-5xl px-6 py-12">
        <div className="text-center">
          <h1 className="text-3xl font-bold">
            <span className="text-white">Team </span>
            <span className="text-[#077c8a]">Members</span>
          </h1>
          <p className="mt-2 text-white/70">
            {team ? team.name : "Loading team..."}
          </p>
        </div>

        {err && (
          <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
            {err}
          </div>
        )}

        {team && (
          <div className="mx-auto mt-10 max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04]">
            <div className="border-b border-white/10 px-6 py-4 text-sm font-semibold tracking-wide text-white/55">
              {showPoints ? (
                <div className="grid grid-cols-3 items-center">
                  <span>MEMBERS ({team.members.length})</span>
                  <span className="text-center">ROLE</span>
                  <span className="text-right text-xs font-normal text-white/40">POINTS</span>
                </div>
              ) : (
                <div className="grid grid-cols-2 items-center">
                  <span>MEMBERS ({team.members.length})</span>
                  <span className="text-right">ROLE</span>
                </div>
              )}
            </div>

            {team.members.map((m) =>
              showPoints ? (
                <div
                  key={m.userId}
                  className="grid grid-cols-3 items-center px-6 py-5 transition hover:bg-white/[0.04]"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                      👤
                    </span>
                    <Link
                      href={`/users/${m.userId}`}
                      className="text-lg font-semibold text-white hover:text-[#077c8a] transition"
                    >
                      {m.username}
                    </Link>
                  </div>

                  <div className="text-center">
                    {team.ownerId && m.userId === team.ownerId ? (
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
              ) : (
                <div
                  key={m.userId}
                  className="grid grid-cols-2 items-center px-6 py-5 transition hover:bg-white/[0.04]"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5">
                      👤
                    </span>
                    <Link
                      href={`/users/${m.userId}`}
                      className="text-lg font-semibold text-white hover:text-[#077c8a] transition"
                    >
                      {m.username}
                    </Link>
                  </div>

                  <div className="text-right">
                    {team.ownerId && m.userId === team.ownerId ? (
                      <span className="rounded-xl border border-[#077c8a]/30 bg-[#077c8a]/10 px-3 py-1 text-xs font-semibold text-white/90">
                        Leader
                      </span>
                    ) : (
                      <span className="rounded-lg px-3 py-1 text-xs text-white/60">Member</span>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </section>
    </main>
  );
}
