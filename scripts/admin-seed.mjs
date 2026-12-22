// Creates the admin user, or resets its password, with a temporary password that must be changed at first sign-in.
// The password is read from the environment and never written to the repository:
//   ADMIN_USERNAME=admin ADMIN_TEMP_PASSWORD='...' CLOUDFLARE_ACCOUNT_ID=... node scripts/admin-seed.mjs
// It writes to D1 through the Cloudflare API (the credential comes from the environment or the network proxy).
// Resetting signs the user out everywhere.
import { webcrypto as crypto } from "node:crypto";

const A = process.env.CLOUDFLARE_ACCOUNT_ID;
const DB = process.env.D1_DATABASE_ID || "6dceee2d-4bce-4230-80ff-417f59dbac1c";
const username = (process.env.ADMIN_USERNAME || "admin").trim();
const password = process.env.ADMIN_TEMP_PASSWORD;
if (!A) throw new Error("CLOUDFLARE_ACCOUNT_ID is required");
if (!password) throw new Error("ADMIN_TEMP_PASSWORD is required");

const ITERATIONS = 100_000; // same as worker/auth.ts
const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, key, 256);
const b64 = (u) => Buffer.from(u).toString("base64");
const now = new Date().toISOString();
const headers = { "content-type": "application/json", ...(process.env.CLOUDFLARE_API_TOKEN ? { authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` } : {}) };
const q = async (sql, params = []) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${A}/d1/database/${DB}/query`, { method: "POST", headers, body: JSON.stringify({ sql, params }) }).then((x) => x.json());
  if (!r.success) throw new Error(JSON.stringify(r.errors));
  return r.result[0].results;
};
await q(
  `INSERT INTO admin_users (id, username, display_name, password_hash, password_salt, password_iterations, must_change_password, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)
   ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, password_salt = excluded.password_salt,
     password_iterations = excluded.password_iterations, must_change_password = 1, failed_attempts = 0, locked_until = NULL, updated_at = excluded.updated_at`,
  [crypto.randomUUID(), username, "Administrator", b64(new Uint8Array(bits)), b64(salt), ITERATIONS, now, now],
);
await q("DELETE FROM admin_sessions WHERE user_id = (SELECT id FROM admin_users WHERE username = ?)", [username]);
await q("INSERT INTO admin_audit (at, username, action, target, detail) VALUES (?, NULL, 'user.seed', ?, 'Temporary password set; change required at sign-in')", [now, username]);
const rows = await q("SELECT username, must_change_password, created_at, updated_at FROM admin_users WHERE username = ?", [username]);
console.log("admin user ready:", rows[0]);
