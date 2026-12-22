// Admin authentication: PBKDF2 password hashes, opaque session cookies (only their SHA-256 is stored), login rate limits.
// Shared by the Worker and by scripts/admin-seed.mjs (which reimplements hashPassword with the same parameters).
import type { D1 } from "./types";

export const PBKDF2_ITERATIONS = 100_000; // the Workers runtime's maximum for PBKDF2
export const SESSION_COOKIE = "__Host-pccp_admin";
export const SESSION_HOURS = 12;
export const MIN_PASSWORD_LENGTH = 12;
const MAX_FAILED_PER_USER = 5;
const LOCK_MINUTES = 15;
const MAX_ATTEMPTS_PER_IP_15M = 20;

const enc = new TextEncoder();
export const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
export const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export async function sha256hex(s: string) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export function randomToken(bytes = 32) {
  return b64(crypto.getRandomValues(new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function hashPassword(password: string, salt: Uint8Array<ArrayBuffer>, iterations = PBKDF2_ITERATIONS) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return b64(new Uint8Array(bits));
}

/** Constant-time comparison of two strings of equal length. */
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export type AdminUser = {
  id: string; username: string; display_name: string | null; password_hash: string; password_salt: string; password_iterations: number;
  must_change_password: number; failed_attempts: number; locked_until: string | null; last_login_at: string | null; password_changed_at: string | null;
};
export type Session = { user: AdminUser; tokenHash: string };

const nowIso = () => new Date().toISOString();

export function passwordProblems(next: string, username: string, current?: string): string | null {
  if (next.length < MIN_PASSWORD_LENGTH) return "tooShort";
  if (next.length > 200) return "tooLong";
  if (current && next === current) return "sameAsCurrent";
  if (next.toLowerCase().includes(username.toLowerCase())) return "containsUsername";
  if (/^(.)\1+$/.test(next)) return "tooSimple";
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(next)).length;
  if (classes < 3) return "needsVariety";
  return null;
}

export async function verifyPassword(user: AdminUser, password: string) {
  const h = await hashPassword(password, unb64(user.password_salt), user.password_iterations);
  return same(h, user.password_hash);
}

export async function login(db: D1, username: string, password: string, ip: string, ua: string):
  Promise<{ ok: true; cookie: string; user: AdminUser } | { ok: false; error: string; status: number }> {
  const day = nowIso().slice(0, 10);
  const ipHash = await sha256hex(`${ip}|${day}|pccp-admin`);
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const attempts = await db.prepare("SELECT COUNT(*) AS n FROM admin_login_attempts WHERE ip_hash = ? AND at > ?").bind(ipHash, since).first<{ n: number }>();
  if ((attempts?.n ?? 0) >= MAX_ATTEMPTS_PER_IP_15M) return { ok: false, error: "rateLimited", status: 429 };
  await db.prepare("INSERT INTO admin_login_attempts (ip_hash, at) VALUES (?, ?)").bind(ipHash, nowIso()).run();

  const user = await db.prepare("SELECT * FROM admin_users WHERE username = ?").bind(username.trim()).first<AdminUser>();
  if (!user) {
    // Same work as a real check, so a missing user cannot be told apart by timing.
    await hashPassword(password, crypto.getRandomValues(new Uint8Array(16)));
    return { ok: false, error: "invalidCredentials", status: 401 };
  }
  if (user.locked_until && user.locked_until > nowIso()) return { ok: false, error: "locked", status: 423 };
  if (!(await verifyPassword(user, password))) {
    const failed = user.failed_attempts + 1;
    const lock = failed >= MAX_FAILED_PER_USER ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : null;
    await db.prepare("UPDATE admin_users SET failed_attempts = ?, locked_until = ? WHERE id = ?").bind(lock ? 0 : failed, lock, user.id).run();
    return { ok: false, error: lock ? "locked" : "invalidCredentials", status: lock ? 423 : 401 };
  }
  const token = randomToken();
  const tokenHash = await sha256hex(token);
  const expires = new Date(Date.now() + SESSION_HOURS * 3600_000).toISOString();
  await db.batch([
    db.prepare("INSERT INTO admin_sessions (token_hash, user_id, created_at, expires_at, last_seen_at, user_agent) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(tokenHash, user.id, nowIso(), expires, nowIso(), ua.slice(0, 300)),
    db.prepare("UPDATE admin_users SET failed_attempts = 0, locked_until = NULL, last_login_at = ? WHERE id = ?").bind(nowIso(), user.id),
    db.prepare("DELETE FROM admin_sessions WHERE expires_at < ?").bind(nowIso()),
    db.prepare("DELETE FROM admin_login_attempts WHERE at < ?").bind(new Date(Date.now() - 86400_000).toISOString()),
  ]);
  return { ok: true, cookie: sessionCookie(token, SESSION_HOURS * 3600), user };
}

export const sessionCookie = (value: string, maxAge: number) =>
  `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

export function readCookie(request: Request, name: string) {
  const raw = request.headers.get("Cookie") || "";
  for (const part of raw.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1);
  }
  return null;
}

export async function getSession(db: D1, request: Request): Promise<Session | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token || token.length < 20) return null;
  const tokenHash = await sha256hex(token);
  const row = await db.prepare("SELECT s.expires_at, s.last_seen_at, u.* FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id WHERE s.token_hash = ?")
    .bind(tokenHash).first<AdminUser & { expires_at: string; last_seen_at: string }>();
  if (!row || row.expires_at < nowIso()) return null;
  if (Date.now() - Date.parse(row.last_seen_at) > 5 * 60_000) {
    await db.prepare("UPDATE admin_sessions SET last_seen_at = ? WHERE token_hash = ?").bind(nowIso(), tokenHash).run();
  }
  return { user: row, tokenHash };
}

export async function changePassword(db: D1, s: Session, current: string, next: string, keepSession: string): Promise<string | null> {
  if (!(await verifyPassword(s.user, current))) return "currentWrong";
  const problem = passwordProblems(next, s.user.username, current);
  if (problem) return problem;
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPassword(next, salt);
  await db.batch([
    db.prepare("UPDATE admin_users SET password_hash = ?, password_salt = ?, password_iterations = ?, must_change_password = 0, password_changed_at = ?, updated_at = ? WHERE id = ?")
      .bind(hash, b64(salt), PBKDF2_ITERATIONS, nowIso(), nowIso(), s.user.id),
    // Every other session of this user ends, so a leaked temporary password stops working everywhere.
    db.prepare("DELETE FROM admin_sessions WHERE user_id = ? AND token_hash != ?").bind(s.user.id, keepSession),
  ]);
  return null;
}
