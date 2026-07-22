"use client";

import { Suspense, useEffect, useMemo, useState, use } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import EventNavbar from "../../components/EventNavbar";
import { useRequireTeam } from "../../components/useRequireTeam";
import { FaTrophy, FaMedal, FaUser } from "react-icons/fa";

const ScoreboardChart = dynamic(() => import("../../components/ScoreboardChart"), { ssr: false });

type TeamRow = {
  rank: number;
  id: string;
  name: string;
  members: number;
  points: number;
  solves: number;
};

type DataPoint = { time: number; points: number };
type TeamLine = { name: string; color: string; data: DataPoint[] };
type ProgressionResp = {
  startsAt: string;
  endsAt: string;
  teams: TeamLine[];
};

type ScoreboardResp = {
  active: boolean;
  event: null | { id: string; name: string; startsAt: string; endsAt: string };
  individual: any[];
  teams: TeamRow[];
};

export default function ScoreboardPage({ params }: { params: Promise<{ eventId: string }> }) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-black text-white" />}>
      <ScoreboardContent params={params} />
    </Suspense>
  );
}

function ScoreboardContent({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = use(params);
  const { loading: guardLoading } = useRequireTeam(eventId || undefined);

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [hidden, setHidden] = useState(false);
  const [data, setData] = useState<ScoreboardResp>({
    active: false,
    event: null,
    individual: [],
    teams: [],
  });
  const [myTeamId, setMyTeamId] = useState<string | null>(null);
  const [progression, setProgression] = useState<ProgressionResp>({
    startsAt: "",
    endsAt: "",
    teams: [],
  });

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const qs = eventId ? `?eventId=${eventId}` : "";
        const [statusRes, meRes] = await Promise.all([
          fetch("/api/scoreboard/status", { cache: "no-store" }),
          fetch(`/api/teams/me${qs}`, { cache: "no-store" }),
        ]);
        const statusData = await statusRes.json().catch(() => ({}));
        const meData = await meRes.json().catch(() => ({}));
        const isAdmin = meData?.isAdmin === true;

        if (statusData.hidden && !isAdmin) {
          if (active) setHidden(true);
          return;
        }

        if (meData?.hasTeam && meData?.team?.id) {
          setMyTeamId(meData.team.id);
        }

        const res = await fetch(`/api/scoreboard${qs}`, { cache: "no-store" });
        const j = (await res.json().catch(() => ({}))) as Partial<ScoreboardResp>;
        if (!res.ok) throw new Error((j as any)?.error || "Failed to load scoreboard");

        if (active) {
          setData({
            active: Boolean(j.active),
            event: (j.event as any) ?? null,
            individual: Array.isArray(j.individual) ? j.individual : [],
            teams: Array.isArray(j.teams) ? j.teams : [],
          });
          setLoading(false);

          // Fetch score progression data for the chart
          fetch(`/api/scoreboard/progression${qs}`, { cache: "no-store" })
            .then((r) => r.json())
            .then((p) => {
              if (active) setProgression(p as ProgressionResp);
            })
            .catch(() => {});
        }
      } catch (e: any) {
        if (active) setErr(e?.message || "Failed to load scoreboard");
      }
    }

    load();
    const interval = setInterval(load, 10000);
    return () => { active = false; clearInterval(interval); };
  }, [eventId]);

  const rows = useMemo(() => data.teams, [data]);
  const myTeam = useMemo(
    () => (myTeamId ? rows.find((t) => t.id === myTeamId) ?? null : null),
    [myTeamId, rows],
  );

  if (guardLoading) return null;

  return (
    <main className="min-h-screen bg-black text-white">
      <EventNavbar />

      <div className="mx-auto max-w-6xl px-6 py-12">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-[#077c8a] mb-2">
            Scoreboard
          </h1>
          <p className="text-white/60">
            {data.active && data.event ? `Event: ${data.event.name}` : "No active event right now"}
          </p>
        </div>

        {hidden ? (
          <div className="rounded-3xl border border-red-500/30 bg-red-500/10 p-8 text-center">
            <div className="text-2xl font-extrabold text-red-400">Scoreboard Hidden</div>
            <p className="mt-2 text-white/60">The scoreboard is temporarily hidden. Check back later.</p>
          </div>
        ) : (
          <>
            {/* Score Chart */}
            <ScoreboardChart teams={progression.teams} />

            {/* Your Team Banner */}
            {myTeam && (
              <div className="mb-6 rounded-xl border border-[#077c8a]/40 bg-[#077c8a]/10 px-6 py-4">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-white/60">Your Team</span>
                  <span className="text-2xl font-bold text-[#077c8a]">#{myTeam.rank}</span>
                  <span className="text-lg font-semibold text-white">{myTeam.name}</span>
                  <span className="ml-auto text-right">
                    <span className="text-lg font-bold text-[#077c8a]">{myTeam.points}</span>
                    <span className="ml-1 text-sm text-white/60">pts</span>
                    <span className="ml-3 text-sm text-white/40">
                      {myTeam.solves} solve{myTeam.solves !== 1 ? "s" : ""}
                    </span>
                  </span>
                </div>
              </div>
            )}

            {/* Card */}
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0a0a0a]">
              <div className="border-b border-white/5 px-6 py-4 text-sm font-semibold text-white/55">
                Team Rankings
              </div>

              {loading ? (
                <div className="px-6 py-10 text-white/60">Loading…</div>
              ) : err ? (
                <div className="px-6 py-10 text-red-400">{err}</div>
              ) : !data.active ? (
                <div className="px-6 py-10 text-white/60">No active event scoreboard yet.</div>
              ) : rows.length === 0 ? (
                <div className="px-6 py-10 text-white/60">No solves yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-white/5 text-xs uppercase tracking-wider text-white/40">
                        <th className="px-6 py-4 font-medium">Rank</th>
                        <th className="px-6 py-4 font-medium">Team Name</th>
                        <th className="px-6 py-4 font-medium">Members</th>
                        <th className="px-6 py-4 font-medium text-right">Points</th>
                        <th className="px-6 py-4 font-medium text-right">Solves</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-white/5 text-sm">
                      {rows.map((item: any) => (
                        <tr
                          key={`team-${item.rank}-${item.name}`}
                          className={`group transition-colors hover:bg-white/[0.02] ${
                            item.id === myTeamId
                              ? "bg-[#077c8a]/10 outline outline-1 outline-[#077c8a]/40"
                              : ""
                          }`}
                        >
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              {item.rank === 1 && <FaTrophy className="text-yellow-500 text-lg" />}
                              {item.rank === 2 && <FaMedal className="text-gray-300 text-lg" />}
                              {item.rank === 3 && <FaMedal className="text-amber-600 text-lg" />}
                              <span
                                className={`font-mono font-bold ${
                                  item.rank <= 3 ? "text-white" : "text-white/60"
                                }`}
                              >
                                {item.rank}
                              </span>
                            </div>
                          </td>

                          <td className="px-6 py-4 font-medium text-white">
                            <Link href={`/${eventId}/teams/${item.id}?from=scoreboard`} className="hover:text-[#077c8a] transition-colors">
                              {item.name}
                            </Link>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 text-white/60">
                              <FaUser className="text-xs" />
                              {item.members ?? 0}
                            </div>
                          </td>

                          <td className="px-6 py-4 text-right font-mono font-bold text-[#077c8a]">
                            {item.points ?? 0}
                          </td>
                          <td className="px-6 py-4 text-right font-mono text-white/60">
                            {item.solves ?? 0}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
