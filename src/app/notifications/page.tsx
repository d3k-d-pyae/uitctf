"use client";

import { useCallback, useEffect, useState } from "react";
import EventNavbar from "../components/EventNavbar";
import { useRequireTeam } from "../components/useRequireTeam";

type NotificationItem = {
  _id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function NotificationsPage() {
  const { loading } = useRequireTeam();
  const [list, setList] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingData, setLoadingData] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setList(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch {
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [loading, load]);

  async function markRead(id: string) {
    await fetch(`/api/notifications/${id}`, { method: "PATCH" });
    setList((prev) =>
      prev.map((n) => (n._id === id ? { ...n, read: true } : n))
    );
    setUnreadCount((c) => Math.max(0, c - 1));
  }

  async function markAllRead() {
    await fetch("/api/notifications", { method: "PATCH" });
    setList((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  }

  if (loading) return null;

  return (
    <main className="min-h-screen bg-black text-white">
      <EventNavbar />

      <div className="mx-auto max-w-4xl px-6 py-10">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              <span className="text-white/80">Admin </span>
              <span className="text-[#077c8a]">Announcements</span>
            </h1>
            {unreadCount > 0 && (
              <p className="mt-1 text-sm text-emerald-400">
                {unreadCount} unread
              </p>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white/80 hover:bg-white/10 transition"
            >
              Mark all read
            </button>
          )}
        </div>

        {loadingData ? (
          <div className="text-center text-white/40 py-12">Loading...</div>
        ) : list.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-white/5 p-12 text-center">
            <p className="text-white/60">No announcements yet.</p>
            <p className="mt-1 text-sm text-white/40">
              Admin announcements will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {list.map((n) => (
              <div
                key={n._id}
                onClick={() => !n.read && markRead(n._id)}
                className={`rounded-2xl border px-5 py-4 transition cursor-pointer ${
                  n.read
                    ? "border-white/5 bg-white/[0.01]"
                    : "border-emerald-500/20 bg-emerald-500/[0.03]"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-white">
                        {n.title}
                      </span>
                      {!n.read && (
                        <span className="h-2 w-2 rounded-full bg-emerald-400 flex-shrink-0" />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-white/60">{n.message}</p>
                    <div className="mt-2 flex items-center gap-3">
                      <span className="text-xs text-white/30">
                        {timeAgo(n.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
