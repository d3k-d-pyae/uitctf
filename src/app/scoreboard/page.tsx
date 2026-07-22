"use client";

import { useEffect } from "react";

export default function ScoreboardRedirect() {
  useEffect(() => {
    window.location.href = "/event";
  }, []);
  return <main className="min-h-screen bg-black text-white" />;
}
