// Admin API against a real SQLite database (node:sqlite) with every migration applied: sign-in, the forced password
// change, origin checks, publishing with conflict detection, application updates and news posts.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import { handleAdmin, slugify } from "../worker/admin";
import { hashPassword, passwordProblems, b64 } from "../worker/auth";
import { handleApi } from "../worker/api";
import { parsePayFragment, payLink } from "../src/lib/membership-form";
import type { D1, D1Stmt } from "../worker/types";

const ORIGIN = "https://pccp.test";

function d1(): { db: D1; raw: DatabaseSync } {
  const raw = new DatabaseSync(":memory:");
  for (const f of readdirSync("migrations").filter((n) => n.endsWith(".sql")).sort()) raw.exec(readFileSync(join("migrations", f), "utf8"));
  const stmt = (sql: string, args: unknown[] = []): D1Stmt => ({
    bind: (...v: unknown[]) => stmt(sql, v),
    async run() { const r = raw.prepare(sql).run(...(args as never[])); return { results: [], meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    async first<T>() { return (raw.prepare(sql).get(...(args as never[])) as T) ?? null; },
    async all<T>() { return { results: raw.prepare(sql).all(...(args as never[])) as T[] }; },
  });
  const db: D1 = {
    prepare: (q) => stmt(q),
    batch: async (list) => {
      raw.exec("BEGIN");
      try {
        const out = [];
        for (const s of list) out.push(await s.all()); // all() also executes writes in node:sqlite
        raw.exec("COMMIT");
        return out;
      } catch (e) { raw.exec("ROLLBACK"); throw e; }
    },
  };
  return { db, raw };
}

async function seed(raw: DatabaseSync, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPassword(password, salt, 1000);
  const now = new Date().toISOString();
  raw.prepare(`INSERT INTO admin_users (id, username, display_name, password_hash, password_salt, password_iterations, must_change_password, created_at, updated_at)
    VALUES ('u1', 'admin', 'Administrator', ?, ?, 1000, 1, ?, ?)`).run(hash, b64(salt), now, now);
}

let env: { DB: D1 };
let raw: DatabaseSync;
let cookie = "";
const call = async (method: string, path: string, json?: unknown, headers: Record<string, string> = {}) => {
  const h = new Headers({ Origin: ORIGIN, "X-PCCP-Admin": "1", ...headers });
  if (cookie) h.set("Cookie", cookie);
  if (json !== undefined) h.set("Content-Type", "application/json");
  const res = await handleAdmin(new Request(`${ORIGIN}/api/admin/${path}`, { method, headers: h, body: json === undefined ? undefined : JSON.stringify(json) }), env);
  const set = res.headers.get("Set-Cookie");
  if (set) cookie = set.split(";")[0];
  const type = res.headers.get("Content-Type") ?? "";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const body: any = type.includes("json") ? await res.json() : await res.text();
  return { status: res.status, body };
};

describe("admin API", () => {
  beforeEach(async () => {
    const x = d1();
    env = { DB: x.db };
    raw = x.raw;
    cookie = "";
    await seed(raw, "Temporary#Pass1");
  });

  it("rejects wrong passwords and locks the account after five failures", async () => {
    for (let i = 0; i < 4; i++) expect((await call("POST", "login", { username: "admin", password: "nope" })).status).toBe(401);
    expect((await call("POST", "login", { username: "admin", password: "nope" })).status).toBe(423);
    // Locked: even the right password is refused for 15 minutes.
    const r = await call("POST", "login", { username: "admin", password: "Temporary#Pass1" });
    expect(r.status).toBe(423);
  });

  it("forces a password change before anything else", async () => {
    const r = await call("POST", "login", { username: "admin", password: "Temporary#Pass1" });
    expect(r.status).toBe(200);
    expect(r.body.user.mustChangePassword).toBe(true);
    expect(cookie).toMatch(/^__Host-pccp_admin=/);
    expect((await call("GET", "dashboard")).status).toBe(403);
    expect((await call("POST", "password", { current: "Temporary#Pass1", next: "short" })).body.error).toBe("tooShort");
    expect((await call("POST", "password", { current: "wrong", next: "A much better pass 9" })).body.error).toBe("currentWrong");
    expect((await call("POST", "password", { current: "Temporary#Pass1", next: "A much better pass 9" })).status).toBe(200);
    expect((await call("GET", "dashboard")).status).toBe(200);
    // The temporary password no longer works.
    cookie = "";
    expect((await call("POST", "login", { username: "admin", password: "Temporary#Pass1" })).status).toBe(401);
  });

  it("refuses changes from other origins or without the admin header", async () => {
    await call("POST", "login", { username: "admin", password: "Temporary#Pass1" });
    expect((await call("POST", "logout", undefined, { Origin: "https://evil.test" })).status).toBe(403);
    expect((await call("POST", "logout", undefined, { "X-PCCP-Admin": "0" })).status).toBe(403);
  });

  it("reports no user, without an error, when signed out", async () => {
    const r = await call("GET", "me");
    expect(r.status).toBe(200);
    expect(r.body.user).toBeNull();
    expect((await call("GET", "applications")).status).toBe(401);
  });

  describe("signed in", () => {
    beforeEach(async () => {
      await call("POST", "login", { username: "admin", password: "Temporary#Pass1" });
      await call("POST", "password", { current: "Temporary#Pass1", next: "A much better pass 9" });
    });

    it("publishes content, rejects a stale publish and restores versions", async () => {
      const content = { i18n: { en: { home: { "hero.title": "New headline." } } } };
      const p1 = await call("POST", "content", { content, baseContentVersion: 0, summary: "Edited Home" });
      expect(p1.status).toBe(200);
      expect(p1.body.contentVersion).toBe(1);
      expect((await call("POST", "content", { content, baseContentVersion: 0 })).status).toBe(409);
      expect((await call("GET", "content")).body.content).toEqual(content);
      const state = raw.prepare("SELECT version, content_version FROM site_state WHERE id = 1").get() as { version: number; content_version: number };
      expect(state.version).toBeGreaterThan(0);
      const r = await call("POST", "content/restore", { version: 0 });
      expect(r.status).toBe(200);
      expect((await call("GET", "content")).body.content).toEqual({});
    });

    it("refuses content that is not website content", async () => {
      expect((await call("POST", "content", { content: { data: { notAKey: 1 } }, baseContentVersion: 0 })).status).toBe(422);
      expect((await call("POST", "content", { content: { images: { "home.intro": "javascript:alert(1)" } }, baseContentVersion: 0 })).status).toBe(422);
    });

    it("updates an application and deletes it only with its reference", async () => {
      const now = new Date().toISOString();
      raw.prepare(`INSERT INTO membership_applications (id, reference, created_at, locale, membership_type, full_name, email, organization, fee_centavos, data, form_version)
        VALUES ('a1845fd1-37c1-4cf9-8ae4-335763563796', 'PCCP-A1845FD1', ?, 'en', 'corporate', 'Ana Cruz', 'ana@example.com', 'Cruz Trading', 3000000, '{}', 2)`).run(now);
      const id = "a1845fd1-37c1-4cf9-8ae4-335763563796";
      const u = await call("PATCH", `applications/${id}`, { status: "approved", paymentStatus: "confirmed", notes: "Board approved." });
      expect(u.status).toBe(200);
      expect(u.body.item.status).toBe("approved");
      expect(u.body.item.payment_confirmed_at).toBeTruthy();
      expect((await call("PATCH", `applications/${id}`, { status: "bogus" })).status).toBe(422);
      expect((await call("DELETE", `applications/${id}`, { confirmReference: "PCCP-WRONG" })).status).toBe(422);
      expect((await call("DELETE", `applications/${id}`, { confirmReference: "PCCP-A1845FD1" })).status).toBe(200);
      expect((await call("GET", `applications/${id}`)).status).toBe(404);
      const csv = await call("GET", "applications/export.csv");
      expect(String(csv.body)).toContain("reference");
    });

    it("posts news with a unique slug that avoids the built-in articles", async () => {
      const item = { title: { en: "Chamber News", pl: null }, excerpt: { en: null, pl: null }, body: { en: [{ type: "p", text: "Hello." }], pl: null },
        images: [{ key: "gallery/community-gathering", alt: { en: null, pl: null } }], category: "news", date: "2026-12-20", location: null, activity: null,
        eventStart: null, eventEnd: null, topics: [], sourceUrl: "" };
      const a = await call("POST", "news", { item, reservedSlugs: ["chamber-news"] });
      expect(a.status).toBe(201);
      expect(a.body.slug).toBe("chamber-news-2");
      const b = await call("POST", "news", { item, reservedSlugs: ["chamber-news"] });
      expect(b.body.slug).toBe("chamber-news-3");
      expect((await call("POST", "news", { item: { ...item, title: { en: "", pl: null } } })).status).toBe(422);
      expect((await call("POST", `news/${a.body.slug}/visibility`, { hidden: true, builtIn: false })).status).toBe(200);
      expect((await call("DELETE", `news/${a.body.slug}`)).status).toBe(200);
      const list = await call("GET", "news");
      expect(list.body.items.map((x: { slug: string }) => x.slug)).toEqual(["chamber-news-3"]);
    });
  });
});

describe("password rules", () => {
  it("needs length, variety and no username", () => {
    expect(passwordProblems("Short1!", "admin")).toBe("tooShort");
    expect(passwordProblems("alllowercaseletters", "admin")).toBe("needsVariety");
    expect(passwordProblems("Admin#Password2026", "admin")).toBe("containsUsername");
    expect(passwordProblems("Kraków-Manila 2026", "admin")).toBeNull();
  });
  it("slugifies titles for article URLs", () => {
    expect(slugify("Poland & the Philippines: 50 Years!")).toBe("poland-the-philippines-50-years");
    expect(slugify("Łódź Business Forum")).toBe("lodz-business-forum");
  });
});

describe("pay later", () => {
  it("saves the application at submit and reopens it from the personal payment link", async () => {
    const { db } = d1();
    const apply = await handleApi(new Request(`${ORIGIN}/api/membership-applications`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        membershipType: "individual", fullName: "Jan Kowalski", email: "jan@example.com", phone: "+48 22 123 4567", organization: "", position: "",
        registrationNumber: "", tin: "123-456-789-000", industry: "Consulting", address: "Warsaw", website: "", connection: "Trade.", expectations: "Contacts.",
        contribution: "Know-how.", feesCommitment: true, declaration: true, privacyConsent: true, locale: "pl", startedAt: Date.now() - 60_000,
      }),
    }), { DB: db });
    expect(apply.status).toBe(201);
    const { id, token, reference } = (await apply.json()) as { id: string; token: string; reference: string };

    const link = payLink(ORIGIN, "pl", id, token);
    expect(link.startsWith(`${ORIGIN}/pl/membership/apply/#pay=`)).toBe(true);
    expect(parsePayFragment(new URL(link).hash)).toEqual({ id, token });
    expect(parsePayFragment("#pay=nonsense")).toBeNull();

    const status = (tok: string) => handleApi(new Request(`${ORIGIN}/api/membership-applications/status`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, token: tok }),
    }), { DB: db });
    const ok = await status(token);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ ok: true, reference, paymentStatus: "awaiting", feeCentavos: 3_000_000 });
    expect((await status("z".repeat(32))).status).toBe(403);

    const report = await handleApi(new Request(`${ORIGIN}/api/membership-applications/payment`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, token, paidOn: "2026-12-21", bankReference: "BDO-1" }),
    }), { DB: db });
    expect(report.status).toBe(200);
    expect(await (await status(token)).json()).toMatchObject({ paymentStatus: "reported" });
  });
});
