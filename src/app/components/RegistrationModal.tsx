"use client";

import { useState } from "react";

type Props = {
  eventName: string;
  eventId: string;
  isUpcoming?: boolean;
  onClose: () => void;
};

async function safeJson(res: Response) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { error: text || "Non-JSON response" };
  }
}

export default function RegistrationModal({ eventName, eventId, isUpcoming, onClose }: Props) {
  const [tab, setTab] = useState<"create" | "join">("create");
  const [joinMethod, setJoinMethod] = useState<"code" | "namepass">("code");

  const [createName, setCreateName] = useState("");
  const [createPass, setCreatePass] = useState("");

  const [inviteCode, setInviteCode] = useState("");

  const [joinName, setJoinName] = useState("");
  const [joinPass, setJoinPass] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [createdInvite, setCreatedInvite] = useState("");

  async function registerForEvent() {
    const regRes = await fetch("/api/events/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ eventId }),
    });
    return safeJson(regRes);
  }

  async function handleCreate() {
    const name = createName.trim();
    const password = createPass;

    if (name.length < 3 || name.length > 32) {
      setError("Team name must be 3–32 characters.");
      return;
    }
    if (password.length < 4 || password.length > 64) {
      setError("Team password must be 4–64 characters.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/teams/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, password, eventId }),
      });

      const data = await safeJson(res);
      if (!res.ok) {
        setError(data?.error || "Failed to create team.");
        setLoading(false);
        return;
      }

      await registerForEvent();
      setCreatedInvite(data.team?.inviteToken || "—");
      setLoading(false);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  async function handleJoin() {
    setLoading(true);
    setError("");

    try {
      let res;
      if (joinMethod === "code") {
        const code = inviteCode.trim().toUpperCase();
        if (!code) {
          setError("Enter an invite code.");
          setLoading(false);
          return;
        }
        res = await fetch("/api/teams/join", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ inviteToken: code, eventId }),
        });
      } else {
        const name = joinName.trim();
        const password = joinPass;

        if (name.length < 2 || name.length > 40) {
          setError("Team name must be 2–40 characters.");
          setLoading(false);
          return;
        }
        if (password.length < 4 || password.length > 72) {
          setError("Invalid password.");
          setLoading(false);
          return;
        }

        res = await fetch("/api/teams/join", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name, password, eventId }),
        });
      }

      const data = await safeJson(res);
      if (!res.ok) {
        setError(data?.error || "Failed to join team.");
        setLoading(false);
        return;
      }

      await registerForEvent();
      if (isUpcoming) {
        onClose();
      } else {
        window.location.href = `/${eventId}/challenges`;
      }
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  if (createdInvite) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0a0a0a] p-8 shadow-2xl text-center">
          <div className="mb-2 text-4xl">🎉</div>
          <h2 className="text-2xl font-bold text-white">Team Created!</h2>
          <p className="mt-1 text-sm text-white/60">Share this invite code with others</p>

          <div className="mt-6 flex items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
            <span className="font-mono text-lg font-bold tracking-wider text-[#077c8a] select-all">
              {createdInvite}
            </span>
            <button
              onClick={() => navigator.clipboard.writeText(createdInvite)}
              className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/20 transition"
            >
              Copy
            </button>
          </div>

          <div className="mt-6 flex gap-3">
            {isUpcoming ? (
              <button
                onClick={onClose}
                className="flex-1 rounded-xl bg-[#077c8a] px-5 py-3 text-sm font-bold text-white hover:opacity-90 transition"
              >
                Done
              </button>
            ) : (
              <>
                <button
                  onClick={() => (window.location.href = `/${eventId}/profile`)}
                  className="flex-1 rounded-xl bg-[#077c8a] px-5 py-3 text-sm font-bold text-white hover:opacity-90 transition"
                >
                  Go to Profile
                </button>
                <button
                  onClick={() => (window.location.href = `/${eventId}/challenges`)}
                  className="flex-1 rounded-xl border border-white/12 bg-white/5 px-5 py-3 text-sm font-bold text-white/85 hover:bg-white/10 transition"
                >
                  Go to Challenges
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0a0a0a] p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <h2 className="text-2xl font-bold text-white">Register for Event</h2>
          <p className="mt-1 text-sm text-white/60">{eventName}</p>
        </div>

        <div className="mb-6 flex rounded-xl border border-white/10 bg-white/5 p-1">
          <button
            onClick={() => { setTab("create"); setError(""); }}
            className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
              tab === "create"
                ? "bg-[#077c8a] text-white"
                : "text-white/60 hover:text-white"
            }`}
          >
            Create Team
          </button>
          <button
            onClick={() => { setTab("join"); setError(""); }}
            className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
              tab === "join"
                ? "bg-[#077c8a] text-white"
                : "text-white/60 hover:text-white"
            }`}
          >
            Join Team
          </button>
        </div>

        {tab === "create" && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-white/70">Team Name</label>
              <input
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="e.g. CyberNinjas"
                className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/40 focus:border-[#077c8a]/70"
              />
            </div>
            <div>
              <label className="text-sm font-semibold text-white/70">Team Password</label>
              <input
                value={createPass}
                onChange={(e) => setCreatePass(e.target.value)}
                placeholder="Create a password"
                type="password"
                className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/40 focus:border-[#077c8a]/70"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {error}
              </div>
            )}

            <button
              onClick={handleCreate}
              disabled={loading}
              className="w-full rounded-xl bg-[#077c8a] px-5 py-3 text-sm font-bold text-white hover:opacity-90 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Creating..." : "Create Team & Register"}
            </button>
          </div>
        )}

        {tab === "join" && (
          <div className="space-y-4">
            <div className="flex rounded-lg border border-white/10 bg-white/5 p-0.5">
              <button
                onClick={() => { setJoinMethod("code"); setError(""); }}
                className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition ${
                  joinMethod === "code"
                    ? "bg-white/10 text-white"
                    : "text-white/50 hover:text-white"
                }`}
              >
                Invite Code
              </button>
              <button
                onClick={() => { setJoinMethod("namepass"); setError(""); }}
                className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition ${
                  joinMethod === "namepass"
                    ? "bg-white/10 text-white"
                    : "text-white/50 hover:text-white"
                }`}
              >
                Name & Password
              </button>
            </div>

            {joinMethod === "code" ? (
              <div>
                <label className="text-sm font-semibold text-white/70">Invite Code</label>
                <input
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  placeholder="e.g. ABC123DEF456"
                  className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 font-mono text-white outline-none placeholder:text-white/40 focus:border-[#077c8a]/70 uppercase"
                />
              </div>
            ) : (
              <>
                <div>
                  <label className="text-sm font-semibold text-white/70">Team Name</label>
                  <input
                    value={joinName}
                    onChange={(e) => setJoinName(e.target.value)}
                    placeholder="Enter team name"
                    className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/40 focus:border-[#077c8a]/70"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-white/70">Team Password</label>
                  <input
                    value={joinPass}
                    onChange={(e) => setJoinPass(e.target.value)}
                    placeholder="Enter team password"
                    type="password"
                    className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/40 focus:border-[#077c8a]/70"
                  />
                </div>
              </>
            )}

            {error && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {error}
              </div>
            )}

            <button
              onClick={handleJoin}
              disabled={loading}
              className="w-full rounded-xl bg-[#077c8a] px-5 py-3 text-sm font-bold text-white hover:opacity-90 transition disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Joining..." : "Join Team & Register"}
            </button>
          </div>
        )}

        <button
          onClick={onClose}
          className="mt-4 w-full text-center text-sm text-white/50 hover:text-white/80 transition"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
