import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI || "";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as unknown as { mongooseCache?: MongooseCache };
const cached = globalForMongoose.mongooseCache ?? { conn: null, promise: null };
globalForMongoose.mongooseCache = cached;

export async function connectMongo() {
  if (cached.conn) return cached.conn;
  if (!MONGODB_URI) throw new Error("MONGODB_URI not set");

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, { dbName: "uitctf" });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
