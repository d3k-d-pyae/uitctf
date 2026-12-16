"use client";

import { Suspense, useCallback, useEffect, useMemo, useState, use } from "react";
import EventNavbar from "../../components/EventNavbar";
import { useRequireTeam } from "../../components/useRequireTeam";
import { playCorrectSound, playIncorrectSound } from "../../components/playCorrectSound";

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

type ChallengeListItem = {
  _id: string;
  title: string;
  category: string;
  points: number;
  author?: string;
  startsAt?: string;
  endsAt?: string;
  solved?: boolean;
  solveCount?: number;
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
  solved?: boolean;
};

const CATS = [
  "All",
  "Forensics",
  "Cryptography",
  "Web Exploitation",
  "Reverse Engineering",
  "Pwn",
  "OSINT",
  "Misc",
  "Steganography",
  "Mobile",
];

function fmtKB(n?: number) {
  const v = Number(n || 0);
  return `${Math.round(v / 1024)} KB`;
}

export default function ChallengesPage({ params }: { params: Promise<{ eventId: string }> }) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-black text-white" />}>
      <ChallengesContent params={params} />
    </Suspense>
  );
}

function ChallengesContent({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = use(params);
  // ✅ require login + team (your hook should redirect to /login or /team)
  const { loading } = useRequireTeam(eventId || undefined);
  const [list, setList] = useState<ChallengeListItem[]>([]);
  const [solvedIds, setSolvedIds] = useState<Set<string>>(new Set());

  const [activeCat, setActiveCat] = useState<string>("All");
  const [q, setQ] = useState("");

  const [paused, setPaused] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ChallengeDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [flag, setFlag] = useState("");
  const [submitLoading, setSubmitLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [resultType, setResultType] = useState<"correct" | "incorrect" | "already" | null>(null);
  const [attemptCount, setAttemptCount] = useState<number | null>(null);
  const [attemptLimit, setAttemptLimit] = useState<number | null>(null);

  const [solvesChallengeId, setSolvesChallengeId] = useState<string | null>(null);
  const [solvesData, setSolvesData] = useState<{ count: number; solves: { username: string; teamName: string; solvedAt: string }[] } | null>(null);
  const [solvesLoading, setSolvesLoading] = useState(false);

  // --- Load challenges list
  useEffect(() => {
    if (loading) return;
    let active = true;

    async function load() {
      try {
        const qs = eventId ? `?eventId=${eventId}` : "";
        const res = await fetch(`/api/challenges${qs}`, { cache: "no-store" });
        const data = await res.json();
        if (!active) return;
        setPaused(data.paused === true);
        if (data.paused) return;

        const challenges: ChallengeListItem[] = data.challenges || [];
        setList(challenges);

        if (Array.isArray(data.solvedIds)) {
          setSolvedIds(new Set(data.solvedIds));
        } else {
          const s = new Set<string>();
          for (const c of challenges) if (c.solved) s.add(c._id);
          setSolvedIds(s);
        }
      } catch {
        if (active) setList([]);
      }
    }

    load();
    const interval = setInterval(load, 15000);
    return () => { active = false; clearInterval(interval); };
  }, [loading, eventId]);

  // --- Open modal + fetch detail
  useEffect(() => {
    if (!openId) {
      setDetail(null);
      setMsg(null);
      setFlag("");
      setAttemptCount(null);
      setAttemptLimit(null);
      return;
    }

    // ✅ prevent undefined bug
    if (!openId || openId === "undefined") return;

    (async () => {
      setDetailLoading(true);
      setDetail(null);
      setMsg(null);
      setFlag("");
      try {
        const res = await fetch(`/api/challenges/${openId}${eventId ? `?eventId=${eventId}` : ""}`, { cache: "no-store" });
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
    const query = q.trim().toLowerCase();
    return list.filter((c) => {
      const catOk = activeCat === "All" || c.category === activeCat;
      const qOk =
        !query ||
        c.title.toLowerCase().includes(query) ||
        c.category.toLowerCase().includes(query);
      return catOk && qOk;
    });
  }, [list, activeCat, q]);

  const grouped = useMemo(() => {
    const map = new Map<string, ChallengeListItem[]>();
    for (const c of filtered) {
      const cat = c.category || "Other";
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(c);
    }
    return Array.from(map.entries());
  }, [filtered]);

  const openSolvesPanel = useCallback((challengeId: string) => {
    setSolvesChallengeId((prev) => prev === challengeId ? null : challengeId);
  }, []);

  useEffect(() => {
    if (!solvesChallengeId) { setSolvesData(null); return; }
    let cancelled = false;
    setSolvesLoading(true);
    setSolvesData(null);
    (async () => {
      try {
        const res = await fetch(`/api/challenges/${solvesChallengeId}/solves${eventId ? `?eventId=${eventId}` : ""}`, { cache: "no-store" });
        const data = await res.json();
        if (!cancelled) {
          if (res.ok) setSolvesData(data);
          else setSolvesData({ count: 0, solves: [] });
        }
      } catch {
        if (!cancelled) setSolvesData({ count: 0, solves: [] });
      } finally {
        if (!cancelled) setSolvesLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [solvesChallengeId]);

  async function submitFlag() {
    if (!detail?._id) return;
    setSubmitLoading(true);
    setMsg(null);
    setResultType(null);
    try {
      const res = await fetch(`/api/challenges/${detail._id}/submit${eventId ? `?eventId=${eventId}` : ""}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ flag }),
      });
      const data = await res.json();

      if (typeof data.attemptCount === "number") setAttemptCount(data.attemptCount);
      if (typeof data.attemptLimit === "number") setAttemptLimit(data.attemptLimit);

      if (!res.ok) {
        setMsg(data?.error || "Incorrect flag.");
        setResultType("incorrect");
        playIncorrectSound();
      } else if (data.alreadySolved) {
        setMsg(data.flagCorrect ? "Already solved!" : "Incorrect flag.");
        setResultType(data.flagCorrect ? "already" : "incorrect");
        if (!data.flagCorrect) playIncorrectSound();
      } else {
        setMsg("Correct! Solved.");
        setResultType("correct");
        playCorrectSound();
        setSolvedIds((prev) => new Set(prev).add(detail._id));

        setList((prev) =>
          prev.map((x) => (x._id === detail._id ? { ...x, solved: true } : x))
        );
      }
    } catch {
      setMsg("Submit failed. Try again.");
      setResultType("incorrect");
      playIncorrectSound();
    } finally {
      setSubmitLoading(false);
    }
  }

  if (loading) return null;

  return (
    <main className="min-h-screen bg-black text-white">
      <EventNavbar />

      <div className="mx-auto max-w-6xl px-6 py-10">
        {/* Title centered */}
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight">
            <span className="text-white/80">CTF </span>
            <span className="text-[#077c8a]">Challenges</span>
          </h1>
          <p className="mt-2 text-white/50">Click a challenge to solve it.</p>
        </div>

        {paused && (
          <div className="mb-8 rounded-3xl border border-red-500/30 bg-red-500/10 p-8 text-center">
            <div className="text-2xl font-extrabold text-red-400">CTF is Paused</div>
            <p className="mt-2 text-white/60">Challenges are temporarily hidden. Check back later.</p>
          </div>
        )}

        {/* Filters */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            {CATS.map((c) => (
              <button
                key={c}
                onClick={() => setActiveCat(c)}
                className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
                  activeCat === c
                    ? "bg-white/10 text-white ring-white/15"
                    : "bg-white/5 text-white/60 ring-white/10 hover:bg-white/10 hover:text-white"
                }`}
              >
                {c}
              </button>
            ))}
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
          {grouped.map(([cat, challenges]) => (
            <div key={cat}>
              <div className="mb-4 flex items-center gap-3">
                <h2 className="text-xl font-bold text-white">
                  {cat}
                  <span className="ml-2 text-base font-normal text-white/50">
                    ({challenges.filter(c => solvedIds.has(c._id) || c.solved).length}/{challenges.length})
                  </span>
                </h2>
              </div>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {challenges.map((c) => {
                  const isSolved = solvedIds.has(c._id) || !!c.solved;
                  const diff =
                    c.points >= 300 ? "HARD" : c.points >= 200 ? "MEDIUM" : "EASY";

                  return (
                    <button
                      key={c._id}
                      onClick={() => setOpenId(c._id)}
                      className={`group relative overflow-hidden rounded-3xl border bg-[#0a0a0a] p-6 text-left transition hover:bg-white/[0.03] ${
                        isSolved ? "border-emerald-500/30" : "border-white/10"
                      }`}
                    >
                      <div className="mb-6 flex items-start justify-between">
                        <span
                          className={`rounded-lg px-3 py-1 text-xs font-bold tracking-wide ${
                            diff === "HARD"
                              ? "bg-red-500/15 text-red-400"
                              : diff === "MEDIUM"
                              ? "bg-yellow-500/15 text-yellow-300"
                              : "bg-emerald-500/15 text-emerald-300"
                          }`}
                        >
                          {diff}
                        </span>

                        <div className="text-right">
                          <div className="font-mono font-bold text-[#077c8a]">
                            {c.points} pts
                          </div>
                          {isSolved && (
                            <div className="mt-1 text-xs font-extrabold text-emerald-400">
                              SOLVED
                            </div>
                          )}
                          <span
                            onClick={(e) => { e.stopPropagation(); openSolvesPanel(c._id); }}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); openSolvesPanel(c._id); } }}
                            role="button"
                            tabIndex={0}
                            className="mt-1 inline-block text-sm text-emerald-400 underline decoration-dotted underline-offset-2 hover:text-emerald-300 transition cursor-pointer"
                          >
                            {c.solveCount ?? 0} solve{(c.solveCount ?? 0) !== 1 ? "s" : ""}
                          </span>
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
          ))}
          {grouped.length === 0 && (
            <div className="text-center text-white/40">No challenges found.</div>
          )}
        </div>
      </div>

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
                  {detail?._id ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); openSolvesPanel(detail._id); }}
                      className="ml-2 text-sm text-emerald-400 underline decoration-dotted underline-offset-2 hover:text-emerald-300 transition"
                    >
                      {list.find((c) => c._id === detail._id)?.solveCount ?? 0} solve{((list.find((c) => c._id === detail._id)?.solveCount ?? 0) !== 1) ? "s" : ""}
                    </button>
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

                  {/* ✅ FILES (Download UI goes here) */}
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

                    <form
                      onSubmit={(e) => { e.preventDefault(); submitFlag(); }}
                      className="flex flex-col gap-3 md:flex-row md:items-center"
                    >
                      <input
                        value={flag}
                        onChange={(e) => { setFlag(e.target.value); setResultType(null); }}
                        placeholder="UITCTF{...}"
                        className={`w-full rounded-xl border bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/30 transition-colors ${
                          resultType === "correct" || resultType === "already"
                            ? "border-emerald-500"
                            : resultType === "incorrect"
                            ? "border-red-500"
                            : "border-white/10"
                        }`}
                      />
                      <button
                        type="submit"
                        disabled={submitLoading}
                        className="rounded-xl bg-[#077c8a] px-6 py-3 text-sm font-extrabold text-white hover:opacity-90 disabled:opacity-60"
                      >
                        {submitLoading ? "Submitting..." : "Submit"}
                      </button>
                    </form>

                    {msg && (
                      <div className={`mt-3 text-sm font-semibold ${
                        resultType === "correct" || resultType === "already"
                          ? "text-emerald-400"
                          : resultType === "incorrect"
                          ? "text-red-400"
                          : "text-white/80"
                      }`}>
                        {msg}
                      </div>
                    )}

                    {attemptCount !== null && attemptLimit !== null && (
                      <div className={`mt-3 text-xs ${attemptCount >= attemptLimit ? "text-red-400 font-semibold" : "text-white/45"}`}>
                        Attempts: {attemptCount}/{attemptLimit}
                      </div>
                    )}

                    <div className="mt-4 text-xs text-white/45">
                      Team-wide solves: once any member solves, the whole team gets credit.
                    </div>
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

      {/* Solves panel */}
      {solvesChallengeId && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-6"
          onClick={() => setSolvesChallengeId(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-3xl border border-white/10 bg-[#0b0b0b] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <h2 className="text-lg font-bold text-white">
                Solvers
                {solvesData ? (
                  <span className="ml-2 text-[#077c8a]">{solvesData.count}</span>
                ) : ""}
              </h2>
              <button
                onClick={() => setSolvesChallengeId(null)}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white/80 hover:bg-white/10 transition"
              >
                Close
              </button>
            </div>
            <div className="px-6 py-5">
              {solvesLoading ? (
                <div className="text-sm text-white/60">Loading...</div>
              ) : solvesData && solvesData.solves.length > 0 ? (
                <div className="max-h-80 space-y-2 overflow-y-auto">
                  {solvesData.solves.map((s, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-4 py-2"
                    >
                      <div>
                        <span className="text-sm font-semibold text-[#077c8a]">
                          {s.teamName}
                        </span>
                        <span className="ml-2 text-xs text-white/40">
                          by {s.username}
                        </span>
                      </div>
                      <div className="text-xs text-white/30">
                        {new Date(s.solvedAt).toLocaleDateString()}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-white/40">No solves yet.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
