"use client";

import { useEffect, useMemo, useState } from "react";
import Navbar from "../components/Navbar";
import { playCorrectSound, playIncorrectSound } from "../components/playCorrectSound";

type PracticeChallenge = {
  _id: string;
  title: string;
  category: string;
  points: number;
  author?: string;
  endsAt: string;
  solved: boolean;
};

type ChallengeFile = {
  fileId: string;
  filename: string;
  contentType?: string;
  size?: number;
};

type ChallengeDetail = {
  _id: string;
  title: string;
  category: string;
  points: number;
  author?: string;
  description?: string;
  files?: ChallengeFile[];
};

const CATS = [
  "Forensics",
  "Cryptography",
  "Web Exploitation",
  "Reverse Engineering",
  "Pwn",
  //"OSINT",
  "Misc",
  //"Steganography",
];

function fmtKB(n?: number) {
  const v = Number(n || 0);
  return `${Math.round(v / 1024)} KB`;
}

function difficulty(points: number) {
  if (points <= 100) return { label: "EASY", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/20" };
  if (points <= 200) return { label: "MEDIUM", cls: "bg-yellow-500/15 text-yellow-300 border-yellow-500/20" };
  return { label: "HARD", cls: "bg-rose-500/15 text-rose-300 border-rose-500/20" };
}

function AutoLink({ text }: { text: string }) {
  const urlRegex = /(https?:\/\/[^\s<]+)/g;
  const parts = text.split(urlRegex);
  return (
    <>
      {parts.map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-[#077c8a] underline hover:opacity-80">
            {part}
          </a>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export default function PracticePage() {
  const [items, setItems] = useState<PracticeChallenge[]>([]);
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");

  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ChallengeDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [flag, setFlag] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    setErr(null);
    const res = await fetch("/api/practice/challenges", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setErr(data?.error || "Failed to load practice challenges");
      return;
    }
    setItems(data.challenges || []);
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!openId) {
      setDetail(null);
      setMsg(null);
      setFlag("");
      return;
    }

    (async () => {
      setDetailLoading(true);
      setDetail(null);
      setMsg(null);
      setFlag("");
      try {
        const res = await fetch(`/api/practice/challenges/${openId}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          setDetail(null);
          setMsg(data?.error || "Challenge not found.");
        } else {
          setDetail(data.challenge as ChallengeDetail);
        }
      } catch {
        setDetail(null);
        setMsg("Challenge not found.");
      } finally {
        setDetailLoading(false);
      }
    })();
  }, [openId]);

  const filtered = useMemo(() => {
    return items.filter((c) => {
      const okCat = cat === "All" ? true : c.category === cat;
      const okQ = !q ? true : (c.title + " " + c.category).toLowerCase().includes(q.toLowerCase());
      return okCat && okQ;
    });
  }, [items, cat, q]);

  async function submitPractice() {
    if (!detail?._id) return;
    setBusy(true);
    setMsg(null);
    setErr(null);

    try {
      const res = await fetch(`/api/practice/challenges/${detail._id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ flag }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) throw new Error(data?.error || "Submit failed");

      if (data.correct) {
        if (!data.alreadySolved) playCorrectSound();
        setMsg(data.alreadySolved ? "Already solved" : "Correct flag (Practice)");
        setItems((prev) => prev.map((x) => (x._id === detail._id ? { ...x, solved: true } : x)));
      } else {
        setErr("Incorrect flag");
        playIncorrectSound();
      }
    } catch (e: any) {
      setErr(e?.message || "Submit failed");
      playIncorrectSound();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <Navbar/>

      <section className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-4xl font-bold">
              <span className="text-white">Practice </span>
              <span className="text-[#077c8a]">Challenges</span>
            </h1>
            <p className="mt-2 text-white/60">
              Ended event challenges appear here for practice. Solves do <span className="text-white">not</span> give score.
            </p>
          </div>

          <div className="flex w-full max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <span className="text-white/40">🔍</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search challenges..."
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {CATS.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
                  cat === c
                    ? "bg-white/10 text-white ring-white/15"
                    : "bg-white/5 text-white/60 ring-white/10 hover:bg-white/10 hover:text-white"
                }`}
              >
                {c}
              </button>
            ))}
            <button
              onClick={() => setCat("All")}
              className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
                cat === "All"
                  ? "bg-white/10 text-white ring-white/15"
                  : "bg-white/5 text-white/60 ring-white/10 hover:bg-white/10 hover:text-white"
              }`}
            >
              All
            </button>
          </div>

          <div className="w-full md:w-[320px]">
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <span className="text-white/40">🔎</span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search challenges..."
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-white/35"
              />
            </div>
          </div>
        </div>

        {/* Grouped by category */}
        <div className="space-y-10">
          {CATS.filter((c) => cat === "All" || c === cat).map((catName) => {
            const challenges = filtered.filter((c) => c.category === catName);
            if (challenges.length === 0) return null;
            const solvedCount = challenges.filter((c) => c.solved).length;
            return (
              <div key={catName}>
                <div className="mb-4 flex items-center gap-3">
                  <h2 className="text-xl font-bold text-white">
                    {catName}
                    <span className="ml-2 text-base font-normal text-white/50">
                      ({solvedCount}/{challenges.length})
                    </span>
                  </h2>
                </div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {challenges.map((c) => {
                    const d = difficulty(c.points);
                    return (
                      <button
                        key={c._id}
                        onClick={() => {
                          setOpenId(c._id);
                          setFlag("");
                          setMsg(null);
                          setErr(null);
                        }}
                        className={[
                          "group relative overflow-hidden rounded-3xl border bg-[#0a0a0a] p-6 text-left transition hover:bg-white/[0.03]",
                          c.solved ? "border-emerald-500/30" : "border-white/10",
                        ].join(" ")}
                      >
                        <div className="mb-6 flex items-start justify-between">
                          <span className={`rounded-lg px-3 py-1 text-xs font-bold tracking-wide ${d.cls}`}>
                            {d.label}
                          </span>
                          <div className="text-right">
                            <div className="font-mono font-bold text-[#077c8a]">{c.points} pts</div>
                            {c.solved && (
                              <div className="mt-1 text-xs font-extrabold text-emerald-400">SOLVED</div>
                            )}
                          </div>
                        </div>
                        <div className="text-2xl font-extrabold text-white">{c.title}</div>
                        {c.author && (
                          <div className="mt-2 text-sm text-[#077c8a]">by {c.author}</div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="py-16 text-center text-white/60">No practice challenges found.</div>
          )}
        </div>
      </section>

      {/* Modal */}
      {openId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6">
          <div className="w-full max-w-3xl overflow-hidden rounded-3xl border border-white/10 bg-[#0b0b0b] shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5">
              <div>
                <div className="text-2xl font-extrabold text-white">
                  {detail?.title || "Loading..."}
                </div>
                <div className="mt-1 text-white/60">
                  {detail?.category || ""}
                  {detail?.points ? (
                    <>
                      {" "}
                      • <span className="text-[#077c8a]">{detail.points} pts</span>
                    </>
                  ) : null}
                  {detail?.author ? (
                    <>
                      {" "}
                      • <span className="text-white/50">by {detail.author}</span>
                    </>
                  ) : null}
                </div>
              </div>
              <button
                onClick={() => setOpenId(null)}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white/80 hover:bg-white/10"
              >
                Close
              </button>
            </div>

            <div className="px-6 py-6">
              {detailLoading ? (
                <div className="text-white/60">Loading...</div>
              ) : detail ? (
                <>
                  {/* Description */}
                  {detail.description ? (
                    <div className="mb-6 whitespace-pre-wrap rounded-2xl border border-white/10 bg-white/5 p-5 text-sm text-white/80">
                      <AutoLink text={detail.description} />
                    </div>
                  ) : null}

                  {/* Files */}
                  {!!detail.files?.length && (
                    <div className="mb-6">
                      <h3 className="mb-3 text-sm font-bold text-white/80">Files</h3>
                      <div className="space-y-3">
                        {detail.files.map((f) => (
                          <div
                            key={f.fileId}
                            className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-white">
                                {f.filename}
                              </p>
                              <p className="text-xs text-white/50">{fmtKB(f.size)}</p>
                            </div>
                            <a
                              href={`/api/files/${f.fileId}`}
                              className="rounded-lg bg-[#077c8a] px-3 py-2 text-sm font-semibold text-white hover:opacity-90"
                            >
                              Download
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Submit flag */}
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
                    <div className="mb-3 text-sm font-bold text-white/80">
                      Submit Flag
                    </div>
                    <input
                      value={flag}
                      onChange={(e) => setFlag(e.target.value)}
                      placeholder="UITCTF{...}"
                      className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/30 focus:border-[#077c8a]/60"
                    />

                    {msg && (
                      <div className="mt-3 text-sm font-semibold text-emerald-400">
                        {msg}
                      </div>
                    )}
                    {err && (
                      <div className="mt-3 text-sm font-semibold text-red-400">
                        {err}
                      </div>
                    )}

                    <button
                      disabled={busy}
                      onClick={submitPractice}
                      className="mt-4 w-full rounded-xl bg-[#077c8a] px-6 py-3 text-sm font-extrabold text-white hover:opacity-90 disabled:opacity-60"
                    >
                      {busy ? "Submitting..." : "Submit"}
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-white/60">
                  {msg || "Challenge not found."}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
