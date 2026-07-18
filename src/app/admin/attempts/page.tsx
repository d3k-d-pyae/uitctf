"use client";

import { useEffect, useState } from "react";

type AttemptRow = {
  id: string;
  username: string;
  teamName: string;
  challengeTitle: string;
  flag: string;
  correct: boolean;
  createdAt: string;
};

export default function AdminAttemptsPage() {
  const [attempts, setAttempts] = useState<AttemptRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [err, setErr] = useState<string | null>(null);
  const [filterCorrect, setFilterCorrect] = useState<string>("");

  async function load(p: number) {
    setErr(null);
    try {
      const adminToken = localStorage.getItem("admin_token") || "";
      const qs = new URLSearchParams({ page: String(p), limit: "50" });
      if (filterCorrect) qs.set("correct", filterCorrect);
      const res = await fetch(`/api/admin/attempts?${qs}`, {
        headers: adminToken ? { "x-admin-token": adminToken } : {},
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to load");
      setAttempts(data.attempts || []);
      setTotal(data.total || 0);
      setPage(data.page || 1);
      setPages(data.pages || 1);
    } catch (e: any) {
      setErr(e?.message || "Failed to load attempts");
    }
  }

  useEffect(() => {
    load(1);
  }, [filterCorrect]);

  useEffect(() => {
    const id = setInterval(() => load(page), 15000);
    return () => clearInterval(id);
  }, [page]);

  return (
    <div className="relative mx-auto max-w-6xl px-6 py-12">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Flag Attempts</h1>
        <p className="mt-1 text-white/60">{total} total attempts</p>
      </div>

      <div className="mb-4 flex items-center gap-4">
        <label className="text-xs font-semibold text-white/60">Filter:</label>
        <select
          value={filterCorrect}
          onChange={(e) => setFilterCorrect(e.target.value)}
          className="rounded-xl border border-white/10 bg-black px-4 py-2 text-sm text-white outline-none"
          style={{ colorScheme: "dark" }}
        >
          <option value="" className="bg-black">All</option>
          <option value="true" className="bg-black">Correct only</option>
          <option value="false" className="bg-black">Incorrect only</option>
        </select>
      </div>

      {err && (
        <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          {err}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.04]">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-xs font-semibold tracking-wide text-white/55">
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Team</th>
              <th className="px-4 py-3">Challenge</th>
              <th className="px-4 py-3">Flag</th>
              <th className="px-4 py-3">Result</th>
              <th className="px-4 py-3">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {attempts.map((a) => (
              <tr key={a.id} className="hover:bg-white/[0.02]">
                <td className="px-4 py-3 text-white">{a.username}</td>
                <td className="px-4 py-3 text-white/80">{a.teamName}</td>
                <td className="px-4 py-3 text-white/80">{a.challengeTitle}</td>
                <td className="max-w-[200px] truncate px-4 py-3 font-mono text-xs text-white/60">
                  {a.flag}
                </td>
                <td className="px-4 py-3">
                  {a.correct ? (
                    <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-400">
                      CORRECT
                    </span>
                  ) : (
                    <span className="rounded-lg bg-red-500/15 px-2 py-0.5 text-xs font-bold text-red-400">
                      INCORRECT
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-white/50">
                  {new Date(a.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
            {attempts.length === 0 && !err && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-white/60">
                  No attempts yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            onClick={() => load(page - 1)}
            disabled={page <= 1}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80 hover:bg-white/10 disabled:opacity-40"
          >
            Prev
          </button>
          <span className="text-sm text-white/60">
            {page} / {pages}
          </span>
          <button
            onClick={() => load(page + 1)}
            disabled={page >= pages}
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/80 hover:bg-white/10 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
