export const runtime = "nodejs";

import { Event } from "@/models/Event";

let cached: { event: any; mode: string } | null = null;
let cacheTime = 0;
const CACHE_TTL = 15_000;

export async function getActiveOrNextEvent() {
  if (cached && Date.now() - cacheTime < CACHE_TTL) {
    return { event: cached.event, mode: cached.mode as "active" | "upcoming" | "none" };
  }

  const now = new Date();

  const active = await Event.findOne({
    startsAt: { $lte: now },
    endsAt: { $gte: now },
  }).sort({ startsAt: 1 });

  if (active) {
    cached = { event: active, mode: "active" };
    cacheTime = Date.now();
    return { event: active, mode: "active" as const };
  }

  const next = await Event.findOne({
    startsAt: { $gt: now },
  }).sort({ startsAt: 1 });

  if (next) {
    cached = { event: next, mode: "upcoming" };
    cacheTime = Date.now();
    return { event: next, mode: "upcoming" as const };
  }

  cached = { event: null, mode: "none" };
  cacheTime = Date.now();
  return { event: null, mode: "none" as const };
}
