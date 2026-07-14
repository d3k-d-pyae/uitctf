import { connectMongo } from "@/lib/mongodb";
import { Pause } from "@/models/Pause";

let cached: { paused: boolean; hidden: boolean } | null = null;
let cacheTime = 0;
const CACHE_TTL = 10_000;

async function getState() {
  if (cached && Date.now() - cacheTime < CACHE_TTL) return cached;
  await connectMongo();
  const doc = await Pause.findById("singleton").lean();
  cached = {
    paused: doc?.paused ?? false,
    hidden: doc?.scoreboardHidden ?? false,
  };
  cacheTime = Date.now();
  return cached;
}

export async function isPaused(): Promise<boolean> {
  try {
    const state = await getState();
    return state.paused;
  } catch {
    return false;
  }
}

export async function setPaused(paused: boolean): Promise<void> {
  await connectMongo();
  await Pause.updateOne({ _id: "singleton" }, { $set: { paused } }, { upsert: true });
  if (cached) cached.paused = paused;
  cacheTime = Date.now();
}

export async function isScoreboardHidden(): Promise<boolean> {
  try {
    const state = await getState();
    return state.hidden;
  } catch {
    return false;
  }
}

export async function setScoreboardHidden(hidden: boolean): Promise<void> {
  await connectMongo();
  await Pause.updateOne({ _id: "singleton" }, { $set: { scoreboardHidden: hidden } }, { upsert: true });
  if (cached) cached.hidden = hidden;
  cacheTime = Date.now();
}


