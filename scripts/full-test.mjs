import { config } from "dotenv";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../.env.local") });

const BASE = "http://localhost:3000";

async function hit(path, method = "GET", body = null, headers = {}) {
  const t = Date.now();
  try {
    const opts = { method, headers: { ...headers } };
    if (body) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    const r = await fetch(BASE + path, opts);
    const ms = Date.now() - t;
    const text = await r.text();
    let data;
    try { data = JSON.parse(text); } catch { data = text; }
    return { status: r.status, ms, data, cookies: r.headers.getSetCookie?.() || [] };
  } catch (e) {
    return { status: "ERR", ms: Date.now() - t, data: null, cookies: [] };
  }
}

async function run() {
  console.log("=== ACCURACY TEST ===\n");

  // 1. Login as admin
  console.log("--- 1. Admin Login ---");
  const login = await hit("/api/auth/login", "POST", { username: "Shuraaa", password: "Shuraaa@2090" });
  console.log(login.status, login.ms + "ms", login.status === 200 ? "OK" : "FAIL");
  const cookie = login.cookies?.[0]?.split(";")[0] || "";
  const authed = { cookie: cookie };

  // 2. Auth me (with cookie)
  console.log("\n--- 2. Auth Me ---");
  const me = await hit("/api/auth/me", "GET", null, { cookie });
  console.log(me.status, me.ms + "ms", me.data?.user?.username === "Shuraaa" ? "OK" : "FAIL");

  // 3. Scoreboard status
  console.log("\n--- 3. Scoreboard Status ---");
  const sbStatus = await hit("/api/scoreboard/status");
  console.log(sbStatus.status, sbStatus.ms + "ms", typeof sbStatus.data?.hidden === "boolean" ? "OK" : "FAIL");

  // 4. Scoreboard
  console.log("\n--- 4. Scoreboard ---");
  const sb = await hit("/api/scoreboard");
  const sbOk = sb.status === 200 && Array.isArray(sb.data?.teams) && typeof sb.data?.active === "boolean";
  console.log(sb.status, sb.ms + "ms", sbOk ? "OK" : "FAIL");

  // 5. Teams listing
  console.log("\n--- 5. Teams ---");
  const teams = await hit("/api/teams");
  const teamsOk = teams.status === 200 && teams.data?.teams;
  console.log(teams.status, teams.ms + "ms", teamsOk ? "OK" : "FAIL");

  // 6. Challenges (requires team + cookie)
  console.log("\n--- 6. Challenges ---");
  // First login as a regular user who has a team
  const regLogin = await hit("/api/auth/login", "POST", { username: "Pyae", password: "Pyae@123" });
  console.log("Regular login:", regLogin.status, regLogin.ms + "ms");
  const regCookie = regLogin.cookies?.[0]?.split(";")[0] || "";
  const challenges = await hit("/api/challenges", "GET", null, { cookie: regCookie });
  const chOk = challenges.status === 200 || challenges.status === 401;
  console.log(challenges.status, challenges.ms + "ms", chOk ? "OK" : "FAIL",
    challenges.data?.paused !== undefined ? "(paused field present)" : "");

  // 7. Admin endpoint (no token — should 401)
  console.log("\n--- 7. Admin Pause (no auth) ---");
  const pauseNoAuth = await hit("/api/admin/pause");
  console.log(pauseNoAuth.status, pauseNoAuth.ms + "ms", pauseNoAuth.status === 401 ? "OK (blocked)" : "FAIL");

  // 8. Admin endpoint (with JWT cookie — admin role)
  console.log("\n--- 8. Admin Pause (with admin JWT) ---");
  const pauseAdmin = await hit("/api/admin/pause", "GET", null, { cookie });
  const pauseOk = pauseAdmin.status === 200 && typeof pauseAdmin.data?.paused === "boolean";
  console.log(pauseAdmin.status, pauseAdmin.ms + "ms", pauseOk ? "OK" : "FAIL");

  // 9. Team create blocked for admin
  console.log("\n--- 9. Team Create (admin blocked) ---");
  const teamCreate = await hit("/api/teams/create", "POST", { name: "Hacker", password: "pass1234" }, { cookie });
  const createBlocked = teamCreate.status === 403 && teamCreate.data?.error?.includes("Admin");
  console.log(teamCreate.status, teamCreate.ms + "ms", createBlocked ? "OK (blocked)" : "FAIL");

  // 10. Team join blocked for admin
  console.log("\n--- 10. Team Join (admin blocked) ---");
  const teamJoin = await hit("/api/teams/join", "POST", { inviteToken: "INVALID" }, { cookie });
  const joinBlocked = teamJoin.status === 403 && teamJoin.data?.error?.includes("Admin");
  console.log(teamJoin.status, teamJoin.ms + "ms", joinBlocked ? "OK (blocked)" : "FAIL");

  // 11. Admin users list (filtered — no admin account shown)
  console.log("\n--- 11. Admin Users List (no admin shown) ---");
  const adminUsers = await hit("/api/admin/users", "GET", null, { cookie, "x-admin-token": process.env.ADMIN_TOKEN || "" });
  const usersOk = adminUsers.status === 200 && Array.isArray(adminUsers.data?.users);
  const hasShuraaa = adminUsers.data?.users?.some(u => u.username === "Shuraaa");
  console.log(adminUsers.status, adminUsers.ms + "ms",
    usersOk ? "OK" : "FAIL",
    hasShuraaa ? "(WARNING: admin visible!)" : "(admin hidden ✓)");

  // 12. User solves page
  console.log("\n--- 12. User Solves ---");
  const solveUser = adminUsers.data?.users?.[0];
  if (solveUser) {
    const solves = await hit(`/api/users/${solveUser._id}/solves`);
    console.log(solves.status, solves.ms + "ms",
      Array.isArray(solves.data?.solves) ? "OK" : "FAIL");
  } else {
    console.log("SKIP (no non-admin users)");
  }

  // 13. Admin endpoint edit/delete protection
  console.log("\n--- 13. Admin Account Protection ---");
  // Get admin user ID
  const meData = me.data?.user;
  if (meData?.id) {
    const editProtect = await hit(`/api/admin/users/${meData.id}`, "PUT",
      { username: "hacked", email: "hacked@uit.edu.mm" },
      { cookie, "x-admin-token": process.env.ADMIN_TOKEN || "" });
    const editBlocked = editProtect.status === 403;
    console.log("Edit blocked:", editProtect.status, editProtect.ms + "ms", editBlocked ? "OK" : "FAIL");

    const delProtect = await hit(`/api/admin/users/${meData.id}`, "DELETE", null,
      { cookie, "x-admin-token": process.env.ADMIN_TOKEN || "" });
    const delBlocked = delProtect.status === 403;
    console.log("Delete blocked:", delProtect.status, delProtect.ms + "ms", delBlocked ? "OK" : "FAIL");
  }

  console.log("\n=== ACCURACY TEST COMPLETE ===");
}

run().catch(e => { console.error("FATAL:", e); process.exit(1); });
