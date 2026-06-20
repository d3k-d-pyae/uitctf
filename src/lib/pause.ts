import { connectMongo } from "@/lib/mongodb";
import { Pause } from "@/models/Pause";

export async function isPaused(): Promise<boolean> {
  try {
    await connectMongo();
    const doc = await Pause.findById("singleton");
    return doc?.paused ?? false;
  } catch {
    return false;
  }
}

export async function setPaused(paused: boolean): Promise<void> {
  await connectMongo();
  await Pause.findByIdAndUpdate(
    "singleton",
    { paused },
    { upsert: true, new: true }
  );
}
