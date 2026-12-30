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
import { defaultForm, type FormDefinition } from "../src/lib/form-schema";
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

    it("saves a form draft, publishes it, refuses a broken or stale form, and restores the original", async () => {
      const start = await call("GET", "form");
      expect(start.status).toBe(200);
      expect(start.body.live.revision).toBe(0);
      expect(start.body.draft).toBeNull();

      const next: FormDefinition = structuredClone(defaultForm());
      next.steps[2].sections[0].fields.push({ id: "size", type: "radio", label: { en: "Company size", pl: "" }, required: true,
        options: [{ id: "s", label: { en: "Small", pl: "" } }, { id: "l", label: { en: "Large", pl: "" } }] });
      expect((await call("POST", "form/draft", { definition: next, baseRevision: 0 })).status).toBe(200);
      expect((await call("GET", "form")).body.draft.definition.steps[2].sections[0].fields.at(-1).id).toBe("size");

      // The email question is needed by the system: a form without it is refused.
      const broken = structuredClone(next);
      broken.steps[1].sections[0].fields = broken.steps[1].sections[0].fields.filter((f) => f.id !== "email");
      expect(await call("POST", "form/publish", { definition: broken, baseRevision: 0 })).toMatchObject({ status: 422, body: { error: "invalidForm" } });

      next.feeCentavos = 3_500_000; // the admin also raised the fee
      const pub = await call("POST", "form/publish", { definition: next, baseRevision: 0, summary: "Added company size" });
      expect(pub.status).toBe(200);
      expect(pub.body.revision).toBe(1);
      expect((await call("POST", "form/publish", { definition: next, baseRevision: 0 })).body.error).toBe("conflict");
      const after = await call("GET", "form");
      expect(after.body.live.revision).toBe(1);
      expect(after.body.draft).toBeNull();

      // The public API now needs the new answer, and keeps the questions as they were asked.
      const body = { membershipType: "individual", fullName: "Jan Kowalski", email: "jan@example.com", phone: "+48 22 123 4567", position: "",
        tin: "123-456-789-000", industry: "Consulting", address: "Warsaw", connection: "Trade.", expectations: "Contacts.", contribution: "Know-how.",
        feesCommitment: true, declaration: true, privacyConsent: true, locale: "en", startedAt: Date.now() - 60_000, formRevision: 1 };
      const send = (b: object) => handleApi(new Request(`${ORIGIN}/api/membership-applications`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }), env);
      expect(await (await send(body)).json()).toMatchObject({ error: "validation", errors: { size: "requiredChoice" } });
      const ok = await send({ ...body, size: "l" });
      expect(ok.status).toBe(201);
      const { id, token, feeCentavos } = (await ok.json()) as { id: string; token: string; feeCentavos: number };
      expect(feeCentavos).toBe(3_500_000);
      const detail = await call("GET", `applications/${id}`);
      expect(detail.body.item.data.size).toBe("l");
      expect(detail.body.item.fee_centavos).toBe(3_500_000);
      expect(detail.body.item.snapshot.sections.flatMap((x: { fields: { id: string }[] }) => x.fields).find((f: { id: string }) => f.id === "size")).toMatchObject({ label: "Company size", options: { l: "Large" } });
      const csv = (await call("GET", "applications/export.csv")).body as string;
      expect(csv.split("\n")[0]).toContain("Company size");
      expect(csv).toContain("Large");

      // An applicant still on the old form is told the form changed instead of seeing an unexplained error.
      expect(await (await send({ ...body, formRevision: 0 })).json()).toMatchObject({ error: "formChanged" });

      expect((await call("POST", "form/restore", { version: 0 })).status).toBe(200);
      // Restoring the original fee does not change what this applicant owes.
      const st = await handleApi(new Request(`${ORIGIN}/api/membership-applications/status`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, token }) }), env);
      expect(await st.json()).toMatchObject({ feeCentavos: 3_500_000 });
      const restored = await call("GET", "form");
      expect(restored.body.live.revision).toBe(2);
      expect(restored.body.live.definition).toEqual(defaultForm());
      expect((await call("GET", "form/history")).body.versions.map((v: { version: number }) => v.version)).toEqual([2, 1]);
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
    const { db, raw: payRaw } = d1();
    await seed(payRaw, "Temporary#Pass1");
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

    // In-memory media bucket: receipts are stored privately under receipts/.
    const store = new Map<string, { bytes: ArrayBuffer; type: string }>();
    const MEDIA = {
      put: async (k: string, v: ArrayBuffer, o?: { httpMetadata?: { contentType?: string } }) => { store.set(k, { bytes: v, type: o?.httpMetadata?.contentType ?? "" }); },
      get: async (k: string) => { const o = store.get(k); return o ? { body: new Blob([o.bytes]).stream(), httpEtag: "e", size: o.bytes.byteLength } : null; },
      delete: async (k: string | string[]) => { for (const x of [k].flat()) store.delete(x); },
    };
    const pay = (bytes: Uint8Array<ArrayBuffer>, name: string) => {
      const fd = new FormData();
      fd.set("id", id); fd.set("token", token); fd.set("paidOn", "2026-12-21");
      fd.set("receipt", new Blob([bytes]), name);
      return handleApi(new Request(`${ORIGIN}/api/membership-applications/payment`, { method: "POST", body: fd }), { DB: db, MEDIA });
    };
    const PDF = new TextEncoder().encode("%PDF-1.4 receipt");
    const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 9, 9, 9]);
    expect((await pay(PDF, "bdo-transfer.pdf")).status).toBe(200);
    expect(await (await status(token)).json()).toMatchObject({ paymentStatus: "reported" });
    const first = [...store.keys()];
    expect(first).toHaveLength(1);
    // A second upload replaces the first; the earlier file is deleted.
    expect((await pay(JPG, "photo.jpg")).status).toBe(200);
    expect(store.size).toBe(1);
    expect(store.has(first[0])).toBe(false);

    // The admin sees and opens the receipt; nobody signed out can.
    env = { DB: db, MEDIA } as unknown as typeof env;
    const anon = await handleAdmin(new Request(`${ORIGIN}/api/admin/applications/${id}/receipt`), env);
    expect(anon.status).toBe(401);
    cookie = "";
    expect((await call("POST", "login", { username: "admin", password: "Temporary#Pass1" })).status).toBe(200);
    expect((await call("POST", "password", { current: "Temporary#Pass1", next: "Kraków-Manila 2026" })).status).toBe(200);
    const detail = await call("GET", `applications/${id}`);
    expect(detail.body.item.receipt).toMatchObject({ name: "photo.jpg", type: "image/jpeg", size: JPG.length });
    expect(detail.body.item).not.toHaveProperty("payment_receipt");
    const view = await handleAdmin(new Request(`${ORIGIN}/api/admin/applications/${id}/receipt?download=1`, { headers: { Cookie: cookie } }), env);
    expect(view.status).toBe(200);
    expect(view.headers.get("Content-Type")).toBe("image/jpeg");
    expect(view.headers.get("Content-Disposition")).toBe(`attachment; filename="${reference}-receipt.jpg"`);
    expect(view.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(new Uint8Array(await view.arrayBuffer())).toEqual(JPG);
    const csv = await call("GET", "applications/export.csv");
    expect(csv.body).toContain("Uploaded (view in admin)");

    // Deleting the application deletes its receipt.
    expect((await call("DELETE", `applications/${id}`, { confirmReference: reference })).status).toBe(200);
    expect(store.size).toBe(0);
  });
});
