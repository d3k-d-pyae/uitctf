import { config } from "dotenv";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../.env.local") });

const base = "http://localhost:3000";

async function hit(path, method = "GET", body = null) {
  const t = Date.now();
  try {
    const opts = { method, headers: {} };
    if (body) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    const r = await fetch(base + path, opts);
    const ms = Date.now() - t;
    const text = await r.text();
    return { status: r.status, ms, text: text.length > 80 ? text.slice(0, 80) + "..." : text };
  } catch (e) {
    return { status: "ERR", ms: Date.now() - t, text: e.message };
  }
}

const endpoints = [
  { path: "/api/scoreboard/status", method: "GET" },
  { path: "/api/scoreboard", method: "GET" },
  { path: "/api/teams", method: "GET" },
  { path: "/api/auth/login", method: "POST", body: { username: "Shuraaa", password: "Shuraaa@2090" } },
  { path: "/api/auth/me", method: "GET" },
  { path: "/api/challenges", method: "GET" },
  { path: "/api/admin/pause", method: "GET" },
];

console.log("=== HTTP BENCHMARK (3 runs each) ===\n");

// warmup
await hit("/api/scoreboard");

for (const ep of endpoints) {
  const times = [];
  const statuses = [];
  for (let i = 0; i < 3; i++) {
    const r = await hit(ep.path, ep.method, ep.body);
    times.push(r.ms);
    statuses.push(r.status);
  }
  const avg = (times.reduce((a, b) => a + b, 0) / times.length).toFixed(0);
  const min = Math.min(...times);
  const max = Math.max(...times);
  const status = statuses[0];
  const ok = status === 200 || (ep.path === "/api/admin/pause" && status === 401) ? "OK" : "MISMATCH";
  console.log(status, `${avg}ms avg (${min}–${max}ms)`.padEnd(25), ok, ep.path);
}

console.log("\n=== DONE ===");
