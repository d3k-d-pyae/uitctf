"use client";

import { useEffect, useRef } from "react";

export default function BackgroundMusic() {
  const ref = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const saved = parseFloat(localStorage.getItem("bgmusic_volume") || "0.3");
    el.volume = isNaN(saved) ? 0.3 : Math.max(0, Math.min(1, saved));
    const savedMuted = localStorage.getItem("bgmusic_muted");
    if (savedMuted !== null) el.muted = savedMuted === "true";
    const savedLoop = localStorage.getItem("bgmusic_loop");
    if (savedLoop !== null) el.loop = savedLoop === "true";
    else el.loop = true;

    let currentActiveUrl = "";

    fetch("/api/music")
      .then((r) => r.json())
      .then((d) => { if (d.url) { el.src = d.url; currentActiveUrl = d.url; } })
      .catch(() => {});

    function startPlayback() {
      el!.play().catch(() => {});
    }

    const firstInteraction = () => {
      startPlayback();
      document.removeEventListener("click", firstInteraction);
      document.removeEventListener("touchstart", firstInteraction);
      document.removeEventListener("keydown", firstInteraction);
    };
    document.addEventListener("click", firstInteraction);
    document.addEventListener("touchstart", firstInteraction);
    document.addEventListener("keydown", firstInteraction);

    const pollInterval = setInterval(() => {
      fetch("/api/music")
        .then((r) => r.json())
        .then((d) => {
          if (d.url && d.url !== currentActiveUrl) {
            currentActiveUrl = d.url;
            el.src = d.url;
            el.load();
            setTimeout(() => startPlayback(), 100);
          }
        })
        .catch(() => {});
    }, 10000);

    function emit() {
      const a = ref.current;
      if (!a) return;
      document.dispatchEvent(
        new CustomEvent("bgmusic:state", {
          detail: {
            currentTime: a.currentTime,
            duration: a.duration || 0,
            paused: a.paused,
            volume: a.volume,
            muted: a.muted,
            loop: a.loop,
          },
        })
      );
    }

    const controller = (e: Event) => {
      const d = (e as CustomEvent).detail;
      if (!d) return;
      if (d.action === "play") el.play().catch(() => {});
      else if (d.action === "pause") el.pause();
      else if (d.action === "toggle") {
        el.paused ? el.play().catch(() => {}) : el.pause();
      } else if (d.action === "seek" && typeof d.time === "number") {
        el.currentTime = d.time;
      } else if (d.action === "playsrc" && typeof d.url === "string") {
        currentActiveUrl = d.url;
        el.src = d.url;
        el.load();
        setTimeout(() => el.play().catch(() => {}), 100);
      } else if (d.action === "src" && typeof d.url === "string") {
        currentActiveUrl = d.url;
        el.src = d.url;
      } else if (d.action === "loop") {
        el.loop = !el.loop;
        localStorage.setItem("bgmusic_loop", String(el.loop));
      }
      if (typeof d.volume === "number") {
        el.volume = Math.max(0, Math.min(1, d.volume));
        localStorage.setItem("bgmusic_volume", String(el.volume));
      }
      if (typeof d.muted === "boolean") {
        el.muted = d.muted;
        localStorage.setItem("bgmusic_muted", String(el.muted));
      }
    };

    function onEnded() {
      if (el && !el.loop) {
        document.dispatchEvent(new CustomEvent("bgmusic:ended"));
      }
    }

    console.log("[BGMusic] Setting up __bgMusic, el.src=", el.src);
    (window as any).__bgMusic = {
      el,
      play: () => { console.log("[BGMusic] play called, el.src=", el.src, "el.paused=", el.paused); el.play().catch((e) => console.error("[BGMusic] play failed", e)); },
      pause: () => { console.log("[BGMusic] pause called"); el.pause(); },
      toggle: () => { console.log("[BGMusic] toggle called, el.paused=", el.paused, "el.src=", el.src); el.paused ? el.play().catch((e) => console.error("[BGMusic] play failed", e)) : el.pause(); },
      seek: (t: number) => { el.currentTime = t; },
      setVolume: (v: number) => { el.volume = Math.max(0, Math.min(1, v)); localStorage.setItem("bgmusic_volume", String(el.volume)); },
      setMuted: (m: boolean) => { el.muted = m; localStorage.setItem("bgmusic_muted", String(el.muted)); },
      toggleLoop: () => { el.loop = !el.loop; localStorage.setItem("bgmusic_loop", String(el.loop)); },
      setSrc: (url: string) => { currentActiveUrl = url; el.src = url; el.load(); setTimeout(() => el.play().catch((e) => console.error("[BGMusic] play after src set failed", e)), 100); },
    };
    console.log("[BGMusic] __bgMusic set up, methods available");

    el.addEventListener("error", (e) => {
      console.error("[BGMusic] audio element error", e, "el.error=", (el as any).error?.message, "el.src=", el.src, "el.networkState=", el.networkState);
    });

    document.addEventListener("bgmusic", controller);
    el.addEventListener("timeupdate", emit);
    el.addEventListener("loadedmetadata", emit);
    el.addEventListener("ended", onEnded);
    const interval = setInterval(emit, 500);

    return () => {
      delete (window as any).__bgMusic;
      document.removeEventListener("click", firstInteraction);
      document.removeEventListener("touchstart", firstInteraction);
      document.removeEventListener("keydown", firstInteraction);
      document.removeEventListener("bgmusic", controller);
      el.removeEventListener("timeupdate", emit);
      el.removeEventListener("loadedmetadata", emit);
      el.removeEventListener("ended", onEnded);
      clearInterval(interval);
      clearInterval(pollInterval);
    };
  }, []);

  return <audio ref={ref} preload="auto" />;
}
