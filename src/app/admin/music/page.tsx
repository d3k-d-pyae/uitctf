"use client";

import { useEffect, useState } from "react";

type Track = {
  _id: string;
  title: string;
  fileUrl: string;
  filename: string;
  size: number;
  isActive: boolean;
  createdAt: string;
};

type PlaylistTrack = {
  title: string;
  url: string;
  _id?: string;
  isDefault: boolean;
};

function fmt(t: number) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function AdminMusicPage() {
  const [playlist, setPlaylist] = useState<PlaylistTrack[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(30);
  const [muted, setMuted] = useState(false);
  const [looping, setLooping] = useState(true);

  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadErr, setUploadErr] = useState<string | null>(null);

  const adminToken = typeof window !== "undefined" ? localStorage.getItem("ADMIN_TOKEN") || "" : "";

  function bg() {
    const m = (window as any).__bgMusic;
    if (!m) console.warn("[AdminMusic] __bgMusic not found on window!");
    return m;
  }

  function fetchPlaylist() {
    fetch("/api/music")
      .then((r) => r.json())
      .then((d) => {
        if (d.tracks) {
          setPlaylist(d.tracks);
          const idx = d.tracks.findIndex((t: PlaylistTrack) => t.url === d.url);
          if (idx >= 0) setCurrentIndex(idx);
        }
      })
      .catch(() => {});
  }

  async function loadTracks() {
    try {
      const res = await fetch("/api/admin/music", {
        headers: adminToken ? { "x-admin-token": adminToken } : {},
      });
      const data = await res.json();
      if (res.ok) setTracks(data.tracks || []);
    } catch {}
  }

  useEffect(() => {
    fetchPlaylist();
    loadTracks();
    setLoading(false);
    const id = setInterval(() => { fetchPlaylist(); loadTracks(); }, 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    function onState(e: Event) {
      const d = (e as CustomEvent).detail;
      if (!d) return;
      setPaused(d.paused);
      setCurrentTime(d.currentTime || 0);
      setDuration(d.duration || 0);
      setVolume(Math.round((d.volume ?? 0.3) * 100));
      setMuted(d.muted ?? false);
      if (typeof d.loop === "boolean") setLooping(d.loop);
    }
    function onEnded() { next(); }
    document.addEventListener("bgmusic:state", onState);
    document.addEventListener("bgmusic:ended", onEnded);
    return () => {
      document.removeEventListener("bgmusic:state", onState);
      document.removeEventListener("bgmusic:ended", onEnded);
    };
  }, [currentIndex, playlist.length]);

  function playIndex(i: number) {
    if (!playlist[i]) return;
    setCurrentIndex(i);
    bg()?.setSrc(playlist[i].url);
    const t = playlist[i] as any;
    if (t._id && !t.isDefault) setActive(t._id);
  }

  function prev() {
    const i = (currentIndex - 1 + playlist.length) % playlist.length;
    playIndex(i);
  }

  function next() {
    const i = (currentIndex + 1) % playlist.length;
    playIndex(i);
  }

  async function setActive(id: string) {
    try {
      const res = await fetch(`/api/admin/music/${id}`, {
        method: "PUT",
        headers: { "x-admin-token": adminToken, "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: true }),
      });
      if (res.ok) {
        setTracks((prev) => prev.map((t) => ({ ...t, isActive: t._id === id })));
        fetchPlaylist();
      }
    } catch {}
  }

  async function deleteTrack(id: string) {
    if (!confirm("Delete this track?")) return;
    try {
      const res = await fetch(`/api/admin/music/${id}`, {
        method: "DELETE",
        headers: { "x-admin-token": adminToken },
      });
      if (res.ok) {
        setTracks((prev) => prev.filter((t) => t._id !== id));
        fetchPlaylist();
        const idx = playlist.findIndex((t) => (t as any)._id === id);
        if (idx >= 0 && idx === currentIndex) playIndex(0);
      }
    } catch {}
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadTitle.trim() || !uploadFile) return;
    setUploading(true);
    setUploadErr(null);
    try {
      const form = new FormData();
      form.set("title", uploadTitle.trim());
      form.set("file", uploadFile);
      const res = await fetch("/api/admin/music", {
        method: "POST",
        headers: { "x-admin-token": adminToken },
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Upload failed");
      setTracks((prev) => [data.track, ...prev]);
      setUploadTitle("");
      setUploadFile(null);
      fetchPlaylist();
    } catch (e: any) {
      setUploadErr(e?.message || "Upload failed");
    }
    setUploading(false);
  }

  if (loading) return null;

  const current = playlist[currentIndex];

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="mb-8 text-4xl font-extrabold tracking-tight">
        <span className="text-white/80">Music </span>
        <span className="text-[#077c8a]">Player</span>
      </h1>

      {err && (
        <div className="mb-6 rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-3 text-sm text-red-300">{err}</div>
      )}

      {/* Player */}
      <div className="mb-8 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
        <div className="mb-4 text-center">
          <div className="text-lg font-bold text-white">{current?.title || "No track"}</div>
          <div className="mt-1 text-sm text-white/50">
            {current?.isDefault ? "Default theme" : "Uploaded track"}
          </div>
        </div>

        {/* Progress */}
        <div className="mb-6 flex items-center gap-4">
          <span className="w-12 text-center text-sm text-white/50 tabular-nums">{fmt(currentTime)}</span>
          <div className="flex-1">
            <input
              type="range"
              min={0}
              max={duration || 1}
              step={0.1}
              value={currentTime}
              onChange={(e) => bg()?.seek(Number(e.target.value))}
              className="w-full accent-[#077c8a] h-1.5 cursor-pointer"
            />
          </div>
          <span className="w-12 text-center text-sm text-white/50 tabular-nums">{fmt(duration)}</span>
        </div>

        {/* Transport */}
        <div className="mb-6 flex items-center justify-center gap-4">
          <button
            onClick={prev}
            className="rounded-xl bg-white/10 px-4 py-3 text-sm font-bold text-white hover:bg-white/20 transition"
          >
            Prev
          </button>

          <button
            onClick={() => bg()?.toggle()}
            className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#077c8a] text-2xl text-white hover:opacity-90 transition"
          >
            {paused ? "\u25B6" : "\u23F8"}
          </button>

          <button
            onClick={next}
            className="rounded-xl bg-white/10 px-4 py-3 text-sm font-bold text-white hover:bg-white/20 transition"
          >
            Next
          </button>
        </div>

        {/* Volume + Loop */}
        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => bg()?.setMuted(!muted)}
              className="text-sm font-bold text-white/60 hover:text-white transition"
            >
              {muted ? "MUTED" : "VOL"}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => bg()?.setVolume(Number(e.target.value) / 100)}
              className="w-28 accent-[#077c8a] h-1.5 cursor-pointer"
            />
            <span className="text-sm text-white/50 w-10">{volume}%</span>
          </div>

          <button
            onClick={() => bg()?.toggleLoop()}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
              looping
                ? "bg-[#077c8a]/20 text-[#077c8a] ring-1 ring-[#077c8a]/40"
                : "bg-white/5 text-white/50 ring-1 ring-white/10 hover:text-white"
            }`}
          >
            {looping ? "Loop: ON" : "Loop: OFF"}
          </button>
        </div>
      </div>

      {/* Upload */}
      <div className="mb-8 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
        <div className="mb-4 text-xl font-extrabold text-white">Upload New Song</div>
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm text-white/55">Title</label>
            <input
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
              placeholder="e.g. Epic Battle Theme"
              className="w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none placeholder:text-white/30"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-white/55">MP3 File (max 50MB)</label>
            <input
              type="file"
              accept="audio/mpeg,audio/mp3"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-white/60 file:mr-3 file:rounded-xl file:border-0 file:bg-[#077c8a] file:px-4 file:py-2 file:text-sm file:font-bold file:text-white hover:file:opacity-90"
            />
          </div>
          <button
            type="submit"
            disabled={uploading || !uploadTitle.trim() || !uploadFile}
            className="rounded-xl bg-[#077c8a] px-6 py-3 text-sm font-extrabold text-white hover:opacity-90 disabled:opacity-60"
          >
            {uploading ? "Uploading..." : "Upload"}
          </button>
          {uploadErr && <div className="text-sm text-red-400">{uploadErr}</div>}
        </form>
      </div>

      {/* Playlist */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
        <div className="mb-4 text-xl font-extrabold text-white">
          Playlist ({playlist.length})
        </div>
        <div className="space-y-1">
          {playlist.map((t, i) => (
            <div
              key={t.url}
              className={`flex items-center gap-4 rounded-xl px-4 py-3 transition ${
                i === currentIndex
                  ? "bg-[#077c8a]/10 border border-[#077c8a]/30"
                  : "border border-transparent hover:bg-white/[0.02]"
              }`}
            >
              <button
                onClick={() => playIndex(i)}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-xs text-white hover:bg-white/20 transition"
              >
                {i === currentIndex && !paused ? "\u23F8" : "\u25B6"}
              </button>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-white truncate">{t.title}</div>
                <div className="text-xs text-white/40">
                  {t.isDefault ? "Default theme" : "Uploaded track"}
                  {!t.isDefault && (
                    <span className="ml-2">
                      &middot; Set active &middot; Delete
                    </span>
                  )}
                </div>
              </div>
              {i === currentIndex && !paused && (
                <span className="text-xs text-[#077c8a]">Playing</span>
              )}
              {i === currentIndex && paused && (
                <span className="text-xs text-white/40">Paused</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Admin Track Management */}
      <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
        <div className="mb-4 text-xl font-extrabold text-white">
          Uploaded Tracks ({tracks.length})
        </div>
        <div className="space-y-2">
          {tracks.map((t) => (
            <div
              key={t._id}
              className="flex items-center gap-4 rounded-xl border border-transparent px-4 py-3 hover:bg-white/[0.02] transition"
            >
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-white truncate">{t.title}</div>
                <div className="text-xs text-white/40">{t.filename} &middot; {(t.size / 1024 / 1024).toFixed(1)} MB</div>
              </div>
              <div className="flex items-center gap-2">
                {t.isActive ? (
                  <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-xs font-bold text-emerald-400">Active</span>
                ) : (
                  <button
                    onClick={() => setActive(t._id)}
                    className="text-xs text-white/40 hover:text-[#077c8a] transition"
                  >
                    Set active
                  </button>
                )}
                <button
                  onClick={() => deleteTrack(t._id)}
                  className="text-xs text-red-400 hover:text-red-300 transition"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}

          {tracks.length === 0 && (
            <div className="py-4 text-center text-sm text-white/40">No uploaded tracks yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
