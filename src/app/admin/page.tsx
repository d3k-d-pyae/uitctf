"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const cards = [
  {
    title: "Users",
    desc: "Manage user accounts, roles, and access.",
    href: "/admin/users",
    icon: "\u{1F464}",
  },
  {
    title: "Teams",
    desc: "View teams per event, ban/unban, rename, delete.",
    href: "/admin/teams",
    icon: "\u{1F465}",
  },
  {
    title: "Events",
    desc: "Create, edit, delete events and set active event.",
    href: "/admin/events",
    icon: "\u{1F4C5}",
  },
  {
    title: "Challenges",
    desc: "Create, edit, upload files, schedule challenges.",
    href: "/admin/challenges",
    icon: "\u{1F9E9}",
  },
];

export default function AdminDashboardPage() {
  const [paused, setPaused] = useState(false);
  const [scoreboardHidden, setScoreboardHidden] = useState(false);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [activeEventId, setActiveEventId] = useState<string | null>(null);
  const [attemptLimit, setAttemptLimit] = useState(10);
  const [attemptLimitSaving, setAttemptLimitSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const saved = localStorage.getItem("ADMIN_TOKEN");
        const headers: Record<string, string> = {};
        if (saved) headers["x-admin-token"] = saved;
        const [pauseRes, sbRes, activeRes] = await Promise.all([
          fetch("/api/admin/pause", { headers }),
          fetch("/api/admin/scoreboard", { headers }),
          fetch("/api/admin/events/active", { headers }),
        ]);
        const pauseData = await pauseRes.json();
        const sbData = await sbRes.json();
        if (pauseRes.ok) setPaused(pauseData.paused === true);
        if (sbRes.ok) setScoreboardHidden(sbData.hidden === true);
        if (activeRes.ok) {
          const activeData = await activeRes.json();
          if (activeData.event) {
            setActiveEventId(activeData.event._id);
            setAttemptLimit(activeData.event.attemptLimit ?? 10);
          }
        }
      } catch (e: any) {
        setErr(e?.message || "Failed to get states");
      }
      setLoading(false);
    })();
  }, []);

  async function togglePause() {
    const input = prompt("Enter admin token to confirm:");
    if (!input || !input.trim()) return;
    setErr(null);
    setToggling(true);
    try {
      const res = await fetch("/api/admin/pause", {
        method: "POST",
        headers: { "x-admin-token": input.trim(), "Content-Type": "application/json" },
        body: JSON.stringify({ paused: !paused }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed");
      setPaused(data.paused === true);
    } catch (e: any) {
      setErr(e?.message || "Toggle failed");
    }
    setToggling(false);
  }

  async function toggleScoreboard() {
    const input = prompt("Enter admin token to confirm:");
    if (!input || !input.trim()) return;
    setErr(null);
    setToggling(true);
    try {
      const res = await fetch("/api/admin/scoreboard", {
        method: "POST",
        headers: { "x-admin-token": input.trim(), "Content-Type": "application/json" },
        body: JSON.stringify({ hidden: !scoreboardHidden }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed");
      setScoreboardHidden(data.hidden === true);
    } catch (e: any) {
      setErr(e?.message || "Toggle failed");
    }
    setToggling(false);
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-10">
        <h1 className="text-4xl font-extrabold tracking-tight">
          <span className="text-white/80">Admin </span>
          <span className="text-[#077c8a]">Dashboard</span>
        </h1>
        <p className="mt-2 text-white/55">
          Quick access to manage Users, Teams, Events, and Challenges.
        </p>
      </div>

      {err !== null && (
        <div className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm text-red-300">
          {err}
        </div>
      )}

      <div className="mb-8">
        <div className="flex items-center justify-between rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <div>
            <div className="text-xl font-extrabold text-white">CTF Pause</div>
            <div className="mt-1 text-sm text-white/55">
              {loading
                ? "Loading..."
                : paused
                ? "Challenges are hidden from players."
                : "Challenges are visible to players."}
            </div>
          </div>
          <button
            onClick={togglePause}
            disabled={toggling || loading}
            className={`rounded-xl px-6 py-3 text-sm font-extrabold transition disabled:opacity-60 ${
              paused
                ? "bg-emerald-500 text-white hover:bg-emerald-600"
                : "bg-red-500 text-white hover:bg-red-600"
            }`}
          >
            {toggling ? "..." : paused ? "Resume" : "Pause"}
          </button>
        </div>
      </div>

      <div className="mb-8">
        <div className="flex items-center justify-between rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <div>
            <div className="text-xl font-extrabold text-white">Scoreboard Visibility</div>
            <div className="mt-1 text-sm text-white/55">
              {loading
                ? "Loading..."
                : scoreboardHidden
                ? "Scoreboard is hidden from players."
                : "Scoreboard is visible to players."}
            </div>
          </div>
          <button
            onClick={toggleScoreboard}
            disabled={toggling || loading}
            className={`rounded-xl px-6 py-3 text-sm font-extrabold transition disabled:opacity-60 ${
              scoreboardHidden
                ? "bg-emerald-500 text-white hover:bg-emerald-600"
                : "bg-red-500 text-white hover:bg-red-600"
            }`}
          >
            {toggling ? "..." : scoreboardHidden ? "Show" : "Hide"}
          </button>
        </div>
      </div>

      <div className="mb-8">
        <div className="flex items-center justify-between rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <div>
            <div className="text-xl font-extrabold text-white">Attempt Limit</div>
            <div className="mt-1 text-sm text-white/55">
              {loading
                ? "Loading..."
                : activeEventId
                ? `Max flag submissions per team per challenge (currently ${attemptLimit})`
                : "No active event."}
            </div>
          </div>
          {activeEventId && (
            <div className="flex items-center gap-3">
              <input
                type="number"
                min={1}
                max={100}
                value={attemptLimit}
                onChange={(e) => setAttemptLimit(Number(e.target.value))}
                className="w-20 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-center text-sm font-bold text-white outline-none"
              />
              <button
                onClick={async () => {
                  if (!activeEventId) return;
                  const input = prompt("Enter admin token to confirm:");
                  if (!input || !input.trim()) return;
                  setAttemptLimitSaving(true);
                  try {
                    const res = await fetch(`/api/admin/events/${activeEventId}`, {
                      method: "PUT",
                      headers: { "x-admin-token": input.trim(), "Content-Type": "application/json" },
                      body: JSON.stringify({ attemptLimit }),
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data?.error || "Failed");
                    setErr(null);
                  } catch (e: any) {
                    setErr(e?.message || "Save failed");
                  }
                  setAttemptLimitSaving(false);
                }}
                disabled={attemptLimitSaving}
                className="rounded-xl bg-[#077c8a] px-5 py-2 text-sm font-extrabold text-white hover:opacity-90 disabled:opacity-60"
              >
                {attemptLimitSaving ? "..." : "Save"}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {cards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="group rounded-3xl border border-white/10 bg-white/[0.03] p-6 transition hover:bg-white/[0.06]"
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-black/40 text-2xl">
                  {c.icon}
                </div>
                <div>
                  <div className="text-xl font-extrabold text-white">{c.title}</div>
                  <div className="mt-1 text-sm text-white/55">{c.desc}</div>
                </div>
              </div>

              <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm font-semibold text-white/70 group-hover:text-white">
                Open {"\u2192"}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
