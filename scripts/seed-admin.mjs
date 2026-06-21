/**
 * Seed script to create / reset the admin user.
 *
 * Usage:
 *   1. Set env vars in .env.local:
 *        MONGODB_URI, ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD
 *   2. Run: node scripts/seed-admin.mjs
 *
 * Always sets the password and role to match ADMIN_PASSWORD / "admin".
 * Safe to run multiple times.
 */

import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { config } from "dotenv";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

config({ path: resolve(__dirname, "../.env.local") });
config({ path: resolve(__dirname, "../.env") });

const { MONGODB_URI, ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!MONGODB_URI) {
  console.error("MONGODB_URI is required.");
  process.exit(1);
}
if (!ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error("ADMIN_USERNAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set.");
  process.exit(1);
}
if (ADMIN_PASSWORD.length < 8) {
  console.error("ADMIN_PASSWORD must be at least 8 characters.");
  process.exit(1);
}

try {
  await mongoose.connect(MONGODB_URI, { dbName: "uitctf" });
  console.log("Connected to MongoDB (db: uitctf)");

  const userSchema = new mongoose.Schema(
    {
      username: { type: String, required: true, unique: true, trim: true },
      email: { type: String, required: true, unique: true, lowercase: true, trim: true },
      password: { type: String, required: true },
      role: { type: String, enum: ["user", "admin"], default: "user" },
      avatar: { type: String, default: "" },
    },
    { timestamps: true },
  );

  const User = mongoose.models.User || mongoose.model("User", userSchema);
  const hashed = await bcrypt.hash(ADMIN_PASSWORD, 12);

  // Look up by username first
  const existing = await User.findOne({ username: ADMIN_USERNAME }).select("_id username role");

  if (existing) {
    await User.updateOne(
      { _id: existing._id },
      { $set: { password: hashed, role: "admin", email: ADMIN_EMAIL.toLowerCase() } },
    );
    console.log(`Admin user "${ADMIN_USERNAME}" updated (password, role, email).`);
  } else {
    await User.create({
      username: ADMIN_USERNAME,
      email: ADMIN_EMAIL.toLowerCase(),
      password: hashed,
      role: "admin",
    });
    console.log(`Admin user "${ADMIN_USERNAME}" created.`);
  }
} catch (err) {
  console.error("Error:", err.message);
  process.exit(1);
} finally {
  await mongoose.disconnect();
}
