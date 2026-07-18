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
  {
    title: "Music",
    desc: "Upload and manage background theme music.",
    href: "/admin/music",
    icon: "\u{1F3B5}",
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

  const [notifTitle, setNotifTitle] = useState("");
  const [notifMessage, setNotifMessage] = useState("");
  const [notifSending, setNotifSending] = useState(false);
  const [notifResult, setNotifResult] = useState<string | null>(null);
  const [sentNotifs, setSentNotifs] = useState<any[] | null>(null);
  const [loadingSent, setLoadingSent] = useState(false);

  async function loadState() {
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
  }

  useEffect(() => {
    loadState();
    const id = setInterval(loadState, 15000);
    return () => clearInterval(id);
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



      <div className="mb-8">
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <div className="mb-4 text-xl font-extrabold text-white">
            Send Announcement
          </div>
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm text-white/55">Title</label>
              <input
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="e.g. Server Maintenance"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none placeholder:text-white/30"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-white/55">Message</label>
              <textarea
                value={notifMessage}
                onChange={(e) => setNotifMessage(e.target.value)}
                placeholder="e.g. CTF will be down for 10 minutes..."
                rows={3}
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none placeholder:text-white/30 resize-none"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={async () => {
                  if (!notifTitle.trim() || !notifMessage.trim()) return;
                  const token = localStorage.getItem("ADMIN_TOKEN");
                  if (!token) { setNotifResult("Admin token not found."); return; }
                  setNotifSending(true);
                  setNotifResult(null);
                  try {
                    const res = await fetch("/api/admin/notification", {
                      method: "POST",
                      headers: { "x-admin-token": token, "Content-Type": "application/json" },
                      body: JSON.stringify({
                        title: notifTitle.trim(),
                        message: notifMessage.trim(),
                      }),
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data?.error || "Failed");
                    setNotifResult("Sent.");
                    setNotifTitle("");
                    setNotifMessage("");
                  } catch (e: any) {
                    setNotifResult(e?.message || "Failed to send.");
                  }
                  setNotifSending(false);
                }}
                disabled={notifSending || !notifTitle.trim() || !notifMessage.trim()}
                className="rounded-xl bg-[#077c8a] px-6 py-3 text-sm font-extrabold text-white hover:opacity-90 disabled:opacity-60"
              >
                {notifSending ? "Sending..." : "Send"}
              </button>
              {notifResult && (
                <span className="text-sm text-emerald-400">{notifResult}</span>
              )}
            </div>
          </div>
          <div className="mt-4">
            <button
              onClick={async () => {
                const token = localStorage.getItem("ADMIN_TOKEN");
                if (!token) return;
                setLoadingSent(true);
                try {
                  const res = await fetch("/api/admin/notification", {
                    headers: { "x-admin-token": token },
                  });
                  const data = await res.json();
                  if (res.ok) setSentNotifs(data.items || []);
                  else setSentNotifs([]);
                } catch {
                  setSentNotifs([]);
                }
                setLoadingSent(false);
              }}
              disabled={loadingSent}
              className="text-sm text-[#077c8a] underline hover:opacity-80"
            >
              {loadingSent ? "Loading..." : sentNotifs ? "Hide sent" : "View sent announcements"}
            </button>
            {sentNotifs && (
              <span className="ml-4 cursor-pointer text-xs text-white/40 hover:text-white/60" onClick={() => setSentNotifs(null)}>
                Clear
              </span>
            )}
          </div>
          {sentNotifs && (
            <div className="mt-4 max-h-60 space-y-2 overflow-y-auto">
              {sentNotifs.length === 0 ? (
                <div className="text-sm text-white/40">No sent announcements.</div>
              ) : (
                sentNotifs.map((n: any) => (
                  <div key={n._id} className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/[0.02] px-4 py-2 text-sm">
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-white">{n.title}</div>
                      <div className="text-white/50 truncate">{n.message}</div>
                      <div className="text-xs text-white/30">
                        {n.readCount} read &middot; {new Date(n.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))
              )}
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
