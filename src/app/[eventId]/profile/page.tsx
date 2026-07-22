"use client";

import { Suspense, useEffect, useState, use } from "react";
import EventNavbar from "../../components/EventNavbar";

type MeResp = {
  user: null | { id: string; username: string; email: string };
};

type TeamResp = {
  team: null | {
    id: string;
    name: string;
    inviteToken?: string;
    isLeader?: boolean;
    eventName?: string;
  };
};

async function safeJson(res: Response) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { error: text || "Non-JSON response" };
  }
}

export default function EventProfilePage({ params }: { params: Promise<{ eventId: string }> }) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-black text-white" />}>
      <EventProfileContent params={params} />
    </Suspense>
  );
}

function EventProfileContent({ params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = use(params);
  const [loading, setLoading] = useState(true);

  const [me, setMe] = useState<MeResp["user"]>(null);
  const [team, setTeam] = useState<TeamResp["team"]>(null);

  const [editing, setEditing] = useState(false);
  const [editUsername, setEditUsername] = useState("");
  const [editEmail, setEditEmail] = useState("");

  const [teamName, setTeamName] = useState("");
  const [teamPass, setTeamPass] = useState("");
  const [createdInvite, setCreatedInvite] = useState("");
  const [joinTab, setJoinTab] = useState<"invite" | "credentials">("invite");
  const [inviteToken, setInviteToken] = useState("");
  const [joinName, setJoinName] = useState("");
  const [joinPassword, setJoinPassword] = useState("");
  const [teamRenaming, setTeamRenaming] = useState(false);
  const [newTeamName, setNewTeamName] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordErr, setPasswordErr] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);

  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function load() {
    setLoading(true);
    setErr("");
    setMsg("");

    try {
      const meRes = await fetch(`/api/auth/me${eventId ? `?eventId=${eventId}` : ""}`, { cache: "no-store" });
      const meData = (await safeJson(meRes)) as MeResp;

      if (!meRes.ok || !meData?.user) {
        window.location.href = "/login";
        return;
      }
      setMe(meData.user);
      setEditUsername(meData.user.username);
      setEditEmail(meData.user.email);

      const tRes = await fetch(`/api/teams/me${eventId ? `?eventId=${eventId}` : ""}`, { cache: "no-store" });
      const tData = (await safeJson(tRes)) as TeamResp;

      if (tRes.ok) setTeam(tData?.team ?? null);
      else setTeam(null);
    } catch (e: any) {
      setErr(e?.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }

  function startEdit() {
    if (!me) return;
    setEditUsername(me.username);
    setEditEmail(me.email);
    setEditing(true);
    setErr("");
    setMsg("");
  }

  async function saveProfile() {
    setErr("");
    setMsg("");

    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: editUsername.trim(), email: editEmail.trim() }),
      });
      const data = await safeJson(res);
      if (!res.ok) throw new Error(data?.error || "Save failed.");

      setMe(data.user);
      setEditing(false);
      setMsg("Profile updated!");
    } catch (e: any) {
      setErr(e?.message || "Save failed.");
    }
  }

  async function renameTeam() {
    if (!team) return;
    setErr("");
    setMsg("");

    const name = newTeamName.trim();
    if (name.length < 3 || name.length > 32) {
      setErr("Team name must be 3–32 characters.");
      return;
    }

    try {
      const res = await fetch("/api/teams/me", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, eventId }),
      });
      const data = await safeJson(res);
      if (!res.ok) throw new Error(data?.error || "Rename failed.");

      setTeam({ ...team, name });
      setTeamRenaming(false);
      setMsg("Team name updated!");
    } catch (e: any) {
      setErr(e?.message || "Rename failed.");
    }
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);

  async function createTeam() {
    setErr("");
    setMsg("");

    const name = teamName.trim();
    const password = teamPass;

    if (name.length < 3 || name.length > 32) {
      setErr("Team name must be 3–32 characters.");
      return;
    }
    if (password.length < 4 || password.length > 64) {
      setErr("Team password must be 4–64 characters.");
      return;
    }

    try {
      const res = await fetch("/api/teams/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, password, eventId: eventId || undefined }),
      });

      const data = await safeJson(res);
      if (!res.ok) throw new Error(data?.error || "Create team failed.");

      setCreatedInvite(data?.inviteToken ?? "");
      setTeamName("");
      setTeamPass("");
    } catch (e: any) {
      setErr(e?.message || "Create team failed.");
    }
  }

  async function joinTeam() {
    setErr("");
    setMsg("");

    try {
      const body: Record<string, string> = {};
      if (joinTab === "invite") {
        if (!inviteToken.trim()) { setErr("Enter an invite code."); return; }
        body.inviteToken = inviteToken.trim();
      } else {
        if (!joinName.trim()) { setErr("Enter the team name."); return; }
        if (!joinPassword) { setErr("Enter the team password."); return; }
        body.name = joinName.trim();
        body.password = joinPassword;
      }
      if (eventId) body.eventId = eventId;

      const res = await fetch("/api/teams/join", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await safeJson(res);
      if (!res.ok) throw new Error(data?.error || "Join team failed.");

      setMsg("Joined team!");
      setInviteToken("");
      setJoinName("");
      setJoinPassword("");
      await load();
    } catch (e: any) {
      setErr(e?.message || "Join team failed.");
    }
  }

  async function changePassword() {
    setPasswordErr("");
    setPasswordMsg("");

    if (!currentPassword) return setPasswordErr("Current password is required.");
    if (!newPassword) return setPasswordErr("New password is required.");
    if (newPassword.length < 6) return setPasswordErr("New password must be at least 6 characters.");
    if (newPassword !== confirmPassword) return setPasswordErr("Passwords do not match.");

    setPasswordBusy(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to change password.");

      setPasswordMsg("Password updated!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (e: any) {
      setPasswordErr(e?.message || "Failed to change password.");
    } finally {
      setPasswordBusy(false);
    }
  }

  if (loading) return null;

  return (
    <main className="min-h-screen bg-black text-white">
      <EventNavbar />

      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="mx-auto max-w-2xl">
          <div className="mb-8 text-center">
            <h1 className="text-4xl font-bold tracking-tight">
              <span className="text-white">Event </span>
              <span className="text-[#077c8a]">Profile</span>
            </h1>
            <p className="mt-2 text-white/60">
              Manage your team and event participation.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-[0_0_0_1px_rgba(255,255,255,0.04)]">
            {editing ? (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-semibold text-white/70">Username</label>
                  <input
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/40"
                  />
                </div>
                <div>
                  <label className="text-sm font-semibold text-white/70">Email</label>
                  <input
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/40"
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={saveProfile}
                    className="flex-1 rounded-xl bg-[#077c8a] px-5 py-3 text-sm font-bold text-white hover:opacity-90 transition"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => { setEditing(false); setErr(""); setMsg(""); }}
                    className="flex-1 rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-bold text-white/70 hover:bg-white/10 transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-lg font-semibold text-white">{me?.username}</div>
                  <div className="mt-1 text-sm text-white/60">{me?.email}</div>
                </div>
                <button
                  onClick={startEdit}
                  className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white transition"
                >
                  Edit
                </button>
              </div>
            )}

            {(err || msg) && (
              <div className="mt-4 rounded-xl border border-white/10 bg-black/30 px-4 py-3">
                {err ? <div className="text-red-300">{err}</div> : null}
                {msg ? <div className="text-emerald-300">{msg}</div> : null}
              </div>
            )}
          </div>

          {/* Change Password */}
          <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-[0_0_0_1px_rgba(255,255,255,0.04)]">
            <div className="text-sm font-semibold text-white/70">Change Password</div>
            <div className="mt-4 space-y-3">
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none placeholder:text-white/40"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none placeholder:text-white/40"
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none placeholder:text-white/40"
              />
              <button
                onClick={changePassword}
                disabled={passwordBusy}
                className="w-full rounded-xl bg-[#077c8a] px-5 py-3 text-sm font-bold text-white hover:opacity-90 transition disabled:opacity-60"
              >
                {passwordBusy ? "Updating..." : "Update Password"}
              </button>
            </div>
            {passwordErr && (
              <div className="mt-3 text-sm text-red-300">{passwordErr}</div>
            )}
            {passwordMsg && (
              <div className="mt-3 text-sm text-emerald-300">{passwordMsg}</div>
            )}
          </div>

          {/* Team section */}
          <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-[0_0_0_1px_rgba(255,255,255,0.04)]">
            {team ? (
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-white/70">Your Team</div>
                    {teamRenaming ? (
                      <div className="mt-2 flex gap-2">
                        <input
                          value={newTeamName}
                          onChange={(e) => setNewTeamName(e.target.value)}
                          className="flex-1 rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/40"
                        />
                        <button
                          onClick={renameTeam}
                          className="rounded-xl bg-[#077c8a] px-4 py-3 text-sm font-bold text-white hover:opacity-90 transition"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => { setTeamRenaming(false); setErr(""); setMsg(""); }}
                          className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold text-white/70 hover:bg-white/10 transition"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="mt-1 text-2xl font-extrabold text-white">{team.name}</div>
                    )}
                    {team.eventName ? (
                      <div className="mt-2 text-sm text-white/50">Event: {team.eventName}</div>
                    ) : null}
                    {team.inviteToken ? (
                      <div className="mt-3 rounded-xl border border-white/10 bg-black/30 px-4 py-3">
                        <div className="text-xs font-semibold text-white/50 uppercase tracking-wider">Invite Code</div>
                        <div className="mt-1 flex items-center gap-2">
                          <code className="text-lg font-bold text-[#077c8a]">{team.inviteToken}</code>
                          <button
                            onClick={() => navigator.clipboard.writeText(team.inviteToken ?? "")}
                            className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70 hover:bg-white/10 transition"
                          >
                            Copy
                          </button>
                        </div>
                      </div>
                    ) : null}
                    <div className="mt-4 flex gap-3">
                      <button
                        onClick={() => (window.location.href = `/${eventId}/challenges`)}
                        className="rounded-xl bg-[#077c8a] px-5 py-3 text-sm font-bold text-white hover:opacity-90 transition"
                      >
                        Go to Challenges →
                      </button>
                      {team.isLeader && (
                        <button
                          onClick={() => { setNewTeamName(team.name); setTeamRenaming(true); }}
                          className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm font-bold text-white/70 hover:bg-white/10 transition"
                        >
                          Rename Team
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : createdInvite ? (
              <div className="text-center">
                <div className="text-xl font-bold text-white">Team Created!</div>
                <div className="mt-4 rounded-xl border border-white/10 bg-black/30 px-4 py-3">
                  <div className="text-xs font-semibold text-white/50 uppercase tracking-wider">
                    Share this invite code with your teammates
                  </div>
                  <div className="mt-2 text-2xl font-extrabold text-[#077c8a] tracking-wider">
                    {createdInvite}
                  </div>
                  <button
                    onClick={() => { navigator.clipboard.writeText(createdInvite); setMsg("Copied!"); }}
                    className="mt-3 rounded-xl border border-white/10 bg-white/5 px-5 py-2 text-sm text-white/70 hover:bg-white/10 transition"
                  >
                    Copy Code
                  </button>
                </div>
                <button
                  onClick={() => { setCreatedInvite(""); load(); }}
                  className="mt-4 rounded-xl bg-[#077c8a] px-5 py-3 text-sm font-bold text-white hover:opacity-90 transition"
                >
                  Continue
                </button>
              </div>
            ) : (
              <>
                <div className="flex border-b border-white/10 mb-6">
                  <button
                    onClick={() => setJoinTab("invite")}
                    className={`flex-1 pb-3 text-sm font-semibold transition ${
                      joinTab === "invite"
                        ? "text-[#077c8a] border-b-2 border-[#077c8a]"
                        : "text-white/40 hover:text-white/70"
                    }`}
                  >
                    Join Team
                  </button>
                  <button
                    onClick={() => setJoinTab("credentials")}
                    className={`flex-1 pb-3 text-sm font-semibold transition ${
                      joinTab === "credentials"
                        ? "text-[#077c8a] border-b-2 border-[#077c8a]"
                        : "text-white/40 hover:text-white/70"
                    }`}
                  >
                    Create Team
                  </button>
                </div>

                {joinTab === "invite" ? (
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-semibold text-white/70">
                        Invite Code
                      </label>
                      <input
                        value={inviteToken}
                        onChange={(e) => setInviteToken(e.target.value)}
                        placeholder="Enter invite code"
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/40"
                      />
                    </div>
                    <button
                      onClick={joinTeam}
                      className="w-full rounded-xl bg-[#077c8a] px-5 py-3 text-sm font-bold text-white hover:opacity-90 transition"
                    >
                      Join Team
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-semibold text-white/70">
                        Team Name
                      </label>
                      <input
                        value={teamName}
                        onChange={(e) => setTeamName(e.target.value)}
                        placeholder="e.g. CyberNinjas"
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/40"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-white/70">
                        Team Password
                      </label>
                      <input
                        value={teamPass}
                        onChange={(e) => setTeamPass(e.target.value)}
                        placeholder="Create a password"
                        type="password"
                        className="mt-2 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white outline-none placeholder:text-white/40"
                      />
                    </div>
                    <button
                      onClick={createTeam}
                      className="w-full rounded-xl bg-[#077c8a] px-5 py-3 text-sm font-bold text-white hover:opacity-90 transition"
                    >
                      Create Team
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
