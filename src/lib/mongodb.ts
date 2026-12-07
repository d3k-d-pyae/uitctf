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
  if (!MONGODB_URI) throw new Error("MONGODB_URI not set");

  // Reuse only a live connection. If the socket dropped, reconnect.
  if (cached.conn && mongoose.connection.readyState === 1) return cached.conn;
  if (cached.conn) {
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, { dbName: "uitctf" })
      .catch((err) => {
        // Don't cache a failed attempt forever — allow the next request to retry.
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
