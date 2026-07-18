"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Track = {
  title: string;
  url: string;
  isDefault: boolean;
};

function fmt(t: number) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function MusicPage() {
  const router = useRouter();
  const [tracks, setTracks] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(30);
  const [muted, setMuted] = useState(false);
  const [looping, setLooping] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (!d.user || d.user.role !== "admin") router.replace("/");
      })
      .catch(() => router.replace("/"));
  }, []);

  useEffect(() => {
    function load() {
      fetch("/api/music")
        .then((r) => r.json())
        .then((d) => {
          if (d.tracks) setTracks(d.tracks);
          const idx = d.tracks?.findIndex((t: Track) => t.url === d.url) ?? -1;
          if (idx >= 0) setCurrentIndex(idx);
        })
        .catch(() => {});
    }
    load();
    const id = setInterval(load, 15000);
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
  }, [currentIndex, tracks.length]);

  function dispatch(action: string, extra?: Record<string, any>) {
    document.dispatchEvent(new CustomEvent("bgmusic", { detail: { action, ...extra } }));
  }

  function playIndex(i: number) {
    if (!tracks[i]) return;
    setCurrentIndex(i);
    dispatch("playsrc", { url: tracks[i].url });
  }

  function prev() {
    const i = (currentIndex - 1 + tracks.length) % tracks.length;
    playIndex(i);
  }

  function next() {
    const i = (currentIndex + 1) % tracks.length;
    playIndex(i);
  }

  const current = tracks[currentIndex];

  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="mb-2 text-4xl font-extrabold tracking-tight">
        <span className="text-white/80">Audio </span>
        <span className="text-[#077c8a]">Control</span>
      </h1>
      <p className="mb-10 text-sm text-white/50">Control background theme music</p>

      {/* Player */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8">
        <div className="mb-6 text-center">
          <div className="text-xl font-bold text-white">{current?.title || "No track"}</div>
          <div className="mt-1 text-sm text-white/40">
            {current?.isDefault ? "Default theme" : "Uploaded track"}
            {current?.url.includes("/api/files/") ? "" : ""}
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
              onChange={(e) => dispatch("seek", { time: Number(e.target.value) })}
              className="w-full accent-[#077c8a] h-1.5 cursor-pointer"
            />
          </div>
          <span className="w-12 text-center text-sm text-white/50 tabular-nums">{fmt(duration)}</span>
        </div>

        {/* Transport buttons */}
        <div className="mb-6 flex items-center justify-center gap-4">
          <button
            onClick={prev}
            className="rounded-xl bg-white/10 px-4 py-3 text-sm font-bold text-white hover:bg-white/20 transition"
          >
            Prev
          </button>

          <button
            onClick={() => dispatch("toggle")}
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
              onClick={() => dispatch("mute", { muted: !muted })}
              className="text-sm font-bold text-white/60 hover:text-white transition"
            >
              {muted ? "MUTED" : "VOL"}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => dispatch("volume", { volume: Number(e.target.value) / 100 })}
              className="w-28 accent-[#077c8a] h-1.5 cursor-pointer"
            />
            <span className="text-sm text-white/50 w-10">{volume}%</span>
          </div>

          <button
            onClick={() => dispatch("loop")}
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

      {/* Playlist */}
      <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
        <div className="mb-4 text-lg font-extrabold text-white">Playlist ({tracks.length})</div>
        <div className="space-y-1">
          {tracks.map((t, i) => (
            <button
              key={t.url}
              onClick={() => playIndex(i)}
              className={`flex w-full items-center gap-4 rounded-xl px-4 py-3 text-left transition ${
                i === currentIndex
                  ? "bg-[#077c8a]/10 border border-[#077c8a]/30"
                  : "border border-transparent hover:bg-white/[0.02]"
              }`}
            >
              <span className="text-xs text-white/40 w-5">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-white truncate">{t.title}</div>
                <div className="text-xs text-white/40">{t.isDefault ? "Default" : "Uploaded"}</div>
              </div>
              {i === currentIndex && !paused && (
                <span className="text-xs text-[#077c8a]">Playing</span>
              )}
              {i === currentIndex && paused && (
                <span className="text-xs text-white/40">Paused</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-4 text-center text-xs text-white/40">
        Uses the global music player — controls apply site-wide.
      </div>
    </div>
  );
}
