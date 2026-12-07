"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FaFlag } from "react-icons/fa";

type MeResp = {
  user: null | { id: string; username: string; email: string };
};

async function safeJson(res: Response) {
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { error: text || "Non-JSON response" };
  }
}

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);

  const [me, setMe] = useState<MeResp["user"]>(null);

  const [editing, setEditing] = useState(false);
  const [editUsername, setEditUsername] = useState("");
  const [editEmail, setEditEmail] = useState("");

  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [passwordErr, setPasswordErr] = useState("");
  const [passwordBusy, setPasswordBusy] = useState(false);

  async function load() {
    setLoading(true);
    setErr("");
    setMsg("");

    try {
      const meRes = await fetch("/api/auth/me", { cache: "no-store" });
      const meData = (await safeJson(meRes)) as MeResp;

      if (!meRes.ok || !meData?.user) {
        window.location.href = "/login";
        return;
      }
      setMe(meData.user);
      setEditUsername(meData.user.username);
      setEditEmail(meData.user.email);
    } catch (e: any) {
      setErr(e?.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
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
      <header className="sticky top-0 z-50 border-b border-white/10 bg-black/70 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 ring-1 ring-white/10">
              <FaFlag className="h-5 w-5 text-[#077c8a]" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              <span className="text-[#077c8a]">Cyber</span>
              <span className="text-white">Arena</span>
            </span>
          </Link>

          <nav className="flex items-center gap-6">
            <Link href="/" className="text-sm font-semibold text-white/70 hover:text-white transition">
              Home
            </Link>
            <Link href="/event" className="text-sm font-semibold text-white/70 hover:text-white transition">
              Event
            </Link>
            <button
              onClick={logout}
              className="text-sm font-semibold text-white/70 hover:text-white transition"
            >
              Logout
            </button>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="mx-auto max-w-2xl">
          <div className="mb-8 text-center">
            <h1 className="text-4xl font-bold tracking-tight">
              <span className="text-white">User </span>
              <span className="text-[#077c8a]">Profile</span>
            </h1>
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
        </div>
      </div>
    </main>
  );
}
