// Admin API (/api/admin/*), used by the admin app at /admin. Every route except login needs a session; while the
// account still has its temporary password, only the password change, "me" and logout are allowed.
//
//   POST   login | logout | password          GET me | dashboard
//   GET    content | content/history          POST content (save and publish) | content/restore
//   GET    applications[?status&payment&type&q] | applications/:id | applications/export.csv
//   PATCH  applications/:id                   DELETE applications/:id
//   GET    applications/:id/receipt[?download=1]   (the applicant's payment receipt, admins only)
//   GET    news                               POST news | PUT news/:slug | POST news/:slug/visibility | DELETE news/:slug
//   GET    media                              POST media | DELETE media/:id
//   GET    form | form/history                POST form/draft | DELETE form/draft | POST form/publish | form/restore
import { defaultForm, sanitizeForm, snapshot, type Snapshot } from "../src/lib/form-schema";
import { changePassword, getSession, login, readCookie, sessionCookie, SESSION_COOKIE, sha256hex, type Session } from "./auth";
import { invalidateLive } from "./site";
import type { D1, SiteEnv } from "./types";

const PREFIX = "/api/admin/";
export const isAdminApi = (url: URL) => url.pathname.startsWith(PREFIX);

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers } });
const nowIso = () => new Date().toISOString();
const MAX_JSON = 2_000_000;

async function body<T = Record<string, unknown>>(request: Request): Promise<T | null> {
  const text = await request.text();
  if (text.length > MAX_JSON) return null;
  try { return JSON.parse(text) as T; } catch { return null; }
}
async function audit(db: D1, s: Session | null, action: string, target = "", detail = "") {
  await db.prepare("INSERT INTO admin_audit (at, username, action, target, detail) VALUES (?, ?, ?, ?, ?)")
    .bind(nowIso(), s?.user.username ?? null, action, target, detail.slice(0, 2000)).run();
}
/** A publish of any kind: the Worker renders every page again with the new version. */
async function bump(db: D1, contentVersion?: number) {
  if (contentVersion === undefined) await db.prepare("UPDATE site_state SET version = version + 1, updated_at = ? WHERE id = 1").bind(nowIso()).run();
  else await db.prepare("UPDATE site_state SET version = version + 1, content_version = ?, updated_at = ? WHERE id = 1").bind(contentVersion, nowIso()).run();
  invalidateLive();
}

export async function handleAdmin(request: Request, env: SiteEnv): Promise<Response> {
  const url = new URL(request.url);
  const db = env.DB;
  if (!db) return json(503, { error: "unavailable" });
  const route = url.pathname.slice(PREFIX.length).replace(/\/$/, "");
  const method = request.method;

  if (method !== "GET" && method !== "HEAD") {
    // Requests that change anything must come from the admin app itself (the cookie is also SameSite=Strict).
    const origin = request.headers.get("Origin");
    if ((origin && origin !== url.origin) || request.headers.get("X-PCCP-Admin") !== "1") return json(403, { error: "origin" });
  }

  if (route === "login" && method === "POST") {
    const b = await body<{ username?: string; password?: string }>(request);
    if (!b?.username || !b.password || b.username.length > 100 || b.password.length > 200) return json(400, { error: "invalidCredentials" });
    const r = await login(db, b.username, b.password, request.headers.get("CF-Connecting-IP") || "", request.headers.get("User-Agent") || "");
    if (!r.ok) return json(r.status, { error: r.error });
    await audit(db, { user: r.user, tokenHash: "" }, "login");
    return json(200, { user: publicUser(r.user) }, { "Set-Cookie": r.cookie });
  }

  const s = await getSession(db, request);
  if (route === "logout" && method === "POST") {
    if (s) await db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(s.tokenHash).run();
    return json(200, { ok: true }, { "Set-Cookie": sessionCookie("", 0) });
  }
  // "me" answers 200 either way, so the sign-in screen loads without a failed request in the console.
  if (route === "me" && method === "GET") return json(200, { user: s ? publicUser(s.user) : null });
  if (!s) return json(401, { error: "unauthenticated" });
  if (route === "password" && method === "POST") {
    const b = await body<{ current?: string; next?: string }>(request);
    if (!b?.current || !b.next) return json(400, { error: "missing" });
    const problem = await changePassword(db, s, b.current, b.next, s.tokenHash);
    if (problem) return json(422, { error: problem });
    await audit(db, s, "password.change");
    return json(200, { ok: true, user: { ...publicUser(s.user), mustChangePassword: false } });
  }
  if (s.user.must_change_password) return json(403, { error: "passwordChangeRequired" });

  try {
    if (route === "dashboard" && method === "GET") return dashboard(db);
    if (route === "content" && method === "GET") return getContent(db);
    if (route === "content" && method === "POST") return publishContent(db, s, request);
    if (route === "content/history" && method === "GET") return contentHistory(db);
    if (route === "content/restore" && method === "POST") return restoreContent(db, s, request);
    if (route === "applications" && method === "GET") return listApplications(db, url);
    if (route === "applications/export.csv" && method === "GET") return exportApplications(db, s);
    const app = route.match(/^applications\/([0-9a-f-]{36})$/);
    if (app && method === "GET") return getApplication(db, app[1]);
    if (app && method === "PATCH") return updateApplication(db, s, app[1], request);
    if (app && method === "DELETE") return deleteApplication(db, env, s, app[1], request);
    const rc = route.match(/^applications\/([0-9a-f-]{36})\/receipt$/);
    if (rc && method === "GET") return applicationReceipt(db, env, rc[1], url);
    if (route === "news" && method === "GET") return listNews(db);
    if (route === "news" && method === "POST") return createNews(db, s, request);
    const n = route.match(/^news\/([a-z0-9-]{1,120})(\/visibility)?$/);
    if (n && !n[2] && method === "PUT") return saveNews(db, s, n[1], request);
    if (n && n[2] && method === "POST") return newsVisibility(db, s, n[1], request);
    if (n && !n[2] && method === "DELETE") return deleteNews(db, s, n[1]);
    if (route === "media" && method === "GET") return listMedia(db);
    if (route === "media" && method === "POST") return uploadMedia(db, env, s, request);
    const m = route.match(/^media\/([a-z0-9-]{8,64})$/);
    if (m && method === "DELETE") return deleteMedia(db, env, s, m[1]);
    if (route === "audit" && method === "GET") return listAudit(db);
    if (route === "form" && method === "GET") return getForm(db);
    if (route === "form/draft" && method === "POST") return saveFormDraft(db, s, request);
    if (route === "form/draft" && method === "DELETE") return discardFormDraft(db, s);
    if (route === "form/publish" && method === "POST") return publishForm(db, s, request);
    if (route === "form/history" && method === "GET") return formHistory(db);
    if (route === "form/restore" && method === "POST") return restoreForm(db, s, request);
  } catch (e) {
    return json(500, { error: "server", detail: e instanceof Error ? e.message : String(e) });
  }
  return json(404, { error: "notFound" });
}

const publicUser = (u: Session["user"]) => ({
  username: u.username, displayName: u.display_name, mustChangePassword: Boolean(u.must_change_password),
  lastLoginAt: u.last_login_at, passwordChangedAt: u.password_changed_at,
});

/* ---------- Dashboard ---------- */
async function dashboard(db: D1) {
  const [apps, byStatus, byPay, recent, state, content, news, media, activity] = await db.batch([
    db.prepare("SELECT COUNT(*) AS n FROM membership_applications"),
    db.prepare("SELECT status, COUNT(*) AS n FROM membership_applications GROUP BY status"),
    db.prepare("SELECT payment_status, COUNT(*) AS n FROM membership_applications GROUP BY payment_status"),
    db.prepare("SELECT id, reference, created_at, status, payment_status, membership_type, full_name, organization FROM membership_applications ORDER BY created_at DESC LIMIT 6"),
    db.prepare("SELECT version, content_version, updated_at FROM site_state WHERE id = 1"),
    db.prepare("SELECT version, published_at, published_by, summary FROM site_content ORDER BY version DESC LIMIT 1"),
    db.prepare("SELECT kind, status, COUNT(*) AS n FROM news_posts GROUP BY kind, status"),
    db.prepare("SELECT COUNT(*) AS n FROM media"),
    db.prepare("SELECT at, username, action, target FROM admin_audit ORDER BY id DESC LIMIT 8"),
  ]);
  return json(200, {
    applications: { total: (apps.results[0] as { n: number }).n, byStatus: byStatus.results, byPayment: byPay.results, recent: recent.results },
    site: { state: state.results[0] ?? null, lastPublish: content.results[0] ?? null },
    news: news.results, media: (media.results[0] as { n: number }).n, activity: activity.results,
  });
}

/* ---------- Website content ---------- */
async function getContent(db: D1) {
  const state = await db.prepare("SELECT version, content_version, updated_at FROM site_state WHERE id = 1").first<{ version: number; content_version: number; updated_at: string }>();
  const cv = state?.content_version ?? 0;
  const row = cv ? await db.prepare("SELECT content, published_at, published_by FROM site_content WHERE version = ?").bind(cv).first<{ content: string; published_at: string; published_by: string }>() : null;
  return json(200, { contentVersion: cv, content: row ? JSON.parse(row.content) : {}, publishedAt: row?.published_at ?? null, publishedBy: row?.published_by ?? null });
}

type Content = { i18n?: Record<string, Record<string, Record<string, string>>>; data?: Record<string, unknown>; images?: Record<string, string> };
function cleanContent(c: unknown): Content | string {
  if (!c || typeof c !== "object" || Array.isArray(c)) return "shape";
  const { i18n, data, images } = c as Content;
  const out: Content = {};
  if (i18n !== undefined) {
    if (typeof i18n !== "object" || !i18n) return "i18n";
    out.i18n = {};
    for (const loc of Object.keys(i18n)) {
      if (loc !== "en" && loc !== "pl") return "locale";
      out.i18n[loc] = {};
      for (const [ns, keys] of Object.entries(i18n[loc] ?? {})) {
        if (!/^[a-z]{2,20}$/.test(ns) || typeof keys !== "object" || !keys) return "namespace";
        const clean: Record<string, string> = {};
        for (const [k, v] of Object.entries(keys)) {
          if (!/^[A-Za-z0-9_.]{1,120}$/.test(k) || typeof v !== "string" || v.length > 20_000) return `key ${ns}:${k}`;
          clean[k] = v;
        }
        if (Object.keys(clean).length) out.i18n[loc][ns] = clean;
      }
    }
  }
  if (data !== undefined) {
    if (typeof data !== "object" || !data || Array.isArray(data)) return "data";
    const allowed = ["org", "contact", "bank", "heroSlides", "overview", "promise", "mission", "vision", "goals", "history", "leadership", "membershipCategories", "membershipBenefits", "privacy"];
    for (const k of Object.keys(data)) if (!allowed.includes(k)) return `data ${k}`;
    out.data = data;
  }
  if (images !== undefined) {
    if (typeof images !== "object" || !images) return "images";
    for (const [k, v] of Object.entries(images)) if (!/^[a-z0-9.-]{3,80}$/i.test(k) || typeof v !== "string" || !/^[a-z0-9/_.-]{1,200}$/i.test(v)) return `image ${k}`;
    out.images = images;
  }
  return out;
}

async function publishContent(db: D1, s: Session, request: Request) {
  const b = await body<{ content?: unknown; baseContentVersion?: number; summary?: string }>(request);
  if (!b) return json(400, { error: "invalid" });
  const content = cleanContent(b.content);
  if (typeof content === "string") return json(422, { error: "invalidContent", detail: content });
  const state = await db.prepare("SELECT content_version FROM site_state WHERE id = 1").first<{ content_version: number }>();
  if ((state?.content_version ?? 0) !== (b.baseContentVersion ?? 0)) return json(409, { error: "conflict", contentVersion: state?.content_version ?? 0 });
  const max = await db.prepare("SELECT COALESCE(MAX(version), 0) AS v FROM site_content").first<{ v: number }>();
  const version = (max?.v ?? 0) + 1;
  const summary = String(b.summary ?? "").slice(0, 500);
  await db.prepare("INSERT INTO site_content (version, content, summary, published_at, published_by) VALUES (?, ?, ?, ?, ?)")
    .bind(version, JSON.stringify(content), summary, nowIso(), s.user.username).run();
  await bump(db, version);
  await audit(db, s, "content.publish", `v${version}`, summary);
  return json(200, { ok: true, contentVersion: version, publishedAt: nowIso() });
}

async function contentHistory(db: D1) {
  const r = await db.prepare("SELECT version, summary, published_at, published_by, length(content) AS bytes FROM site_content ORDER BY version DESC LIMIT 50").all();
  return json(200, { versions: r.results });
}

async function restoreContent(db: D1, s: Session, request: Request) {
  const b = await body<{ version?: number }>(request);
  const v = Number(b?.version);
  if (!Number.isInteger(v) || v < 0) return json(400, { error: "invalid" });
  let content = "{}";
  if (v > 0) {
    const row = await db.prepare("SELECT content FROM site_content WHERE version = ?").bind(v).first<{ content: string }>();
    if (!row) return json(404, { error: "notFound" });
    content = row.content;
  }
  const max = await db.prepare("SELECT COALESCE(MAX(version), 0) AS v FROM site_content").first<{ v: number }>();
  const version = (max?.v ?? 0) + 1;
  const summary = v > 0 ? `Restored version ${v}` : "Restored the built-in content";
  await db.prepare("INSERT INTO site_content (version, content, summary, published_at, published_by) VALUES (?, ?, ?, ?, ?)")
    .bind(version, content, summary, nowIso(), s.user.username).run();
  await bump(db, version);
  await audit(db, s, "content.restore", `v${v}`, summary);
  return json(200, { ok: true, contentVersion: version, content: JSON.parse(content) });
}

/* ---------- Membership applications ---------- */
const APP_STATUSES = ["new", "in_review", "approved", "declined", "archived"];
const PAY_STATUSES = ["awaiting", "reported", "confirmed", "refunded"];
const LIST_COLS = "id, reference, created_at, status, locale, membership_type, membership_type_label, full_name, email, organization, fee_centavos, payment_status, payment_reported_at, payment_date, payment_confirmed_at, reviewed_at";

async function listApplications(db: D1, url: URL) {
  const where: string[] = [];
  const args: unknown[] = [];
  const status = url.searchParams.get("status");
  const payment = url.searchParams.get("payment");
  const type = url.searchParams.get("type");
  const q = (url.searchParams.get("q") || "").trim().slice(0, 100);
  if (status && APP_STATUSES.includes(status)) { where.push("status = ?"); args.push(status); }
  if (payment && PAY_STATUSES.includes(payment)) { where.push("payment_status = ?"); args.push(payment); }
  if (type && /^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(type)) { where.push("membership_type = ?"); args.push(type); }
  if (q) { where.push("(full_name LIKE ? OR email LIKE ? OR organization LIKE ? OR reference LIKE ?)"); const like = `%${q}%`; args.push(like, like, like, like); }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const limit = Math.min(Number(url.searchParams.get("limit")) || 50, 200);
  const offset = Math.max(Number(url.searchParams.get("offset")) || 0, 0);
  const [rows, total, counts, types] = await db.batch([
    db.prepare(`SELECT ${LIST_COLS} FROM membership_applications ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`).bind(...args, limit, offset),
    db.prepare(`SELECT COUNT(*) AS n FROM membership_applications ${w}`).bind(...args),
    db.prepare("SELECT status, COUNT(*) AS n FROM membership_applications GROUP BY status"),
    db.prepare("SELECT membership_type AS id, MAX(membership_type_label) AS label FROM membership_applications GROUP BY membership_type ORDER BY MIN(created_at)"),
  ]);
  return json(200, { items: rows.results, total: (total.results[0] as { n: number }).n, counts: counts.results, types: types.results });
}

async function getApplication(db: D1, id: string) {
  const row = await db.prepare(`SELECT ${LIST_COLS}, data, form_version, form_revision, form_snapshot, payment_reference, payment_payer, payment_receipt, notes, reviewed_by, status_changed_at, user_agent FROM membership_applications WHERE id = ?`)
    .bind(id).first<Record<string, unknown> & { data: string; form_snapshot: string | null; membership_type: string; payment_receipt: string | null }>();
  if (!row) return json(404, { error: "notFound" });
  // Applications sent before the form builder answered the built-in form.
  const snap = row.form_snapshot ? (JSON.parse(row.form_snapshot) as Snapshot) : snapshot(BUILT_IN_FORM, 0, row.membership_type);
  const history = await db.prepare("SELECT at, username, action, detail FROM admin_audit WHERE target = ? ORDER BY id DESC LIMIT 30").bind(row.reference).all();
  const rec = row.payment_receipt ? (JSON.parse(row.payment_receipt) as { name: string; type: string; size: number; at: string }) : null;
  const receipt = rec ? { name: rec.name, type: rec.type, size: rec.size, at: rec.at } : null;
  return json(200, { item: { ...row, form_snapshot: undefined, payment_receipt: undefined, receipt, snapshot: snap, data: JSON.parse(row.data) }, history: history.results });
}

async function updateApplication(db: D1, s: Session, id: string, request: Request) {
  const b = await body<{ status?: string; paymentStatus?: string; notes?: string }>(request);
  if (!b) return json(400, { error: "invalid" });
  const cur = await db.prepare("SELECT reference, status, payment_status, notes FROM membership_applications WHERE id = ?").bind(id).first<{ reference: string; status: string; payment_status: string; notes: string | null }>();
  if (!cur) return json(404, { error: "notFound" });
  const sets: string[] = [];
  const args: unknown[] = [];
  const changes: string[] = [];
  if (b.status !== undefined && b.status !== cur.status) {
    if (!APP_STATUSES.includes(b.status)) return json(422, { error: "status" });
    sets.push("status = ?", "status_changed_at = ?", "reviewed_at = ?", "reviewed_by = ?"); args.push(b.status, nowIso(), nowIso(), s.user.username);
    changes.push(`status ${cur.status} -> ${b.status}`);
  }
  if (b.paymentStatus !== undefined && b.paymentStatus !== cur.payment_status) {
    if (!PAY_STATUSES.includes(b.paymentStatus)) return json(422, { error: "paymentStatus" });
    sets.push("payment_status = ?", "payment_confirmed_at = ?"); args.push(b.paymentStatus, b.paymentStatus === "confirmed" ? nowIso() : null);
    changes.push(`payment ${cur.payment_status} -> ${b.paymentStatus}`);
  }
  if (b.notes !== undefined && b.notes !== (cur.notes ?? "")) {
    sets.push("notes = ?"); args.push(String(b.notes).slice(0, 5000));
    changes.push("notes updated");
  }
  if (!sets.length) return json(200, { ok: true, unchanged: true });
  await db.prepare(`UPDATE membership_applications SET ${sets.join(", ")} WHERE id = ?`).bind(...args, id).run();
  await audit(db, s, "application.update", cur.reference, changes.join("; "));
  return getApplication(db, id);
}

/** Streams an applicant's payment receipt to a signed-in admin. Only the four checked file types are ever stored,
 *  and they are served with nosniff and a locked-down policy, so a receipt can only be viewed, never run. */
async function applicationReceipt(db: D1, env: SiteEnv, id: string, url: URL) {
  const row = await db.prepare("SELECT reference, payment_receipt FROM membership_applications WHERE id = ?").bind(id).first<{ reference: string; payment_receipt: string | null }>();
  if (!row?.payment_receipt || !env.MEDIA) return json(404, { error: "notFound" });
  const rec = JSON.parse(row.payment_receipt) as { key: string; name: string; type: string };
  if (!rec.key.startsWith(`receipts/${id}/`)) return json(404, { error: "notFound" });
  const obj = await env.MEDIA.get(rec.key);
  if (!obj) return json(404, { error: "notFound" });
  const ext = rec.key.split(".").pop();
  const file = `${row.reference}-receipt.${ext}`;
  return new Response(obj.body, {
    headers: {
      "Content-Type": rec.type,
      "Content-Disposition": `${url.searchParams.get("download") ? "attachment" : "inline"}; filename="${file}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; object-src 'self'",
    },
  });
}

async function deleteApplication(db: D1, env: SiteEnv, s: Session, id: string, request: Request) {
  const b = await body<{ confirmReference?: string }>(request);
  const cur = await db.prepare("SELECT reference, payment_receipt FROM membership_applications WHERE id = ?").bind(id).first<{ reference: string; payment_receipt: string | null }>();
  if (!cur) return json(404, { error: "notFound" });
  if (b?.confirmReference !== cur.reference) return json(422, { error: "confirm" });
  await db.prepare("DELETE FROM membership_applications WHERE id = ?").bind(id).run();
  // The receipt goes with the application.
  if (cur.payment_receipt && env.MEDIA) await env.MEDIA.delete((JSON.parse(cur.payment_receipt) as { key: string }).key).catch(() => {});
  await audit(db, s, "application.delete", cur.reference, "Deleted with all its data");
  return json(200, { ok: true });
}

const csvCell = (v: unknown) => {
  let t = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`; // keeps spreadsheet apps from running a cell as a formula
  return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
};
async function exportApplications(db: D1, s: Session) {
  const r = await db.prepare(`SELECT ${LIST_COLS}, data, form_snapshot, payment_reference, payment_payer, payment_receipt, notes FROM membership_applications ORDER BY created_at DESC`)
    .all<Record<string, unknown> & { data: string; form_snapshot: string | null; membership_type: string }>();
  // One column per question ever asked: the live form's order first, then questions that only older forms had.
  const cols: { id: string; label: string }[] = [];
  const seen = new Set<string>();
  const add = (snap: Snapshot) => { for (const sec of snap.sections) for (const f of sec.fields) if (!seen.has(f.id)) { seen.add(f.id); cols.push({ id: f.id, label: f.label }); } };
  const live = await liveFormDef(db);
  add(snapshot(live.definition, live.revision, ""));
  const rows = r.results.map((row) => {
    const snap = row.form_snapshot ? (JSON.parse(row.form_snapshot) as Snapshot) : snapshot(BUILT_IN_FORM, 0, row.membership_type);
    add(snap);
    return { row, snap, d: JSON.parse(row.data) as Record<string, unknown> };
  });
  const head = ["reference", "created_at", "status", "membership_type", "fee_php", "payment_status", "payment_date", "payment_receipt", "payment_reference", "payment_payer", "payment_confirmed_at", "locale", ...cols.map((c) => c.label), "notes"];
  const lines = [head.map(csvCell).join(",")];
  const show = (snap: Snapshot, id: string, v: unknown) => {
    const f = snap.sections.flatMap((x) => x.fields).find((x) => x.id === id);
    const name = (o: string) => f?.options?.[o] ?? o;
    if (v === true) return "Yes";
    if (v === false || v === undefined || v === null) return "";
    if (Array.isArray(v)) return v.map((x) => name(String(x))).join("; ");
    return f?.options ? name(String(v)) : v;
  };
  for (const { row, snap, d } of rows) {
    lines.push([row.reference, row.created_at, row.status, row.membership_type_label || row.membership_type, Number(row.fee_centavos) / 100, row.payment_status, row.payment_date, row.payment_receipt ? "Uploaded (view in admin)" : "", row.payment_reference, row.payment_payer, row.payment_confirmed_at, row.locale,
      ...cols.map((c) => show(snap, c.id, d[c.id])), row.notes].map(csvCell).join(","));
  }
  await audit(db, s, "applications.export", "", `${r.results.length} rows`);
  return new Response(`\uFEFF${lines.join("\r\n")}\r\n`, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="pccp-applications-${nowIso().slice(0, 10)}.csv"`, "Cache-Control": "no-store" },
  });
}

/* ---------- Membership form builder ---------- */
const BUILT_IN_FORM = defaultForm();
const MAX_FORM_JSON = 300_000;

async function liveFormDef(db: D1) {
  const st = await db.prepare("SELECT form_revision FROM site_state WHERE id = 1").first<{ form_revision: number }>();
  const rev = st?.form_revision ?? 0;
  if (rev > 0) {
    const row = await db.prepare("SELECT definition, published_at, published_by FROM form_versions WHERE version = ?").bind(rev).first<{ definition: string; published_at: string; published_by: string }>();
    const d = row ? sanitizeForm(JSON.parse(row.definition)) : null;
    if (d && typeof d === "object") return { revision: rev, definition: d, publishedAt: row!.published_at, publishedBy: row!.published_by };
  }
  return { revision: 0, definition: BUILT_IN_FORM, publishedAt: null, publishedBy: null };
}

async function getForm(db: D1) {
  const [live, draft, counts] = await Promise.all([
    liveFormDef(db),
    db.prepare("SELECT definition, base_revision, updated_at, updated_by FROM form_draft WHERE id = 1").first<{ definition: string; base_revision: number; updated_at: string; updated_by: string }>(),
    db.prepare("SELECT form_revision AS revision, COUNT(*) AS n FROM membership_applications GROUP BY form_revision").all<{ revision: number; n: number }>(),
  ]);
  return json(200, {
    live, builtIn: BUILT_IN_FORM,
    draft: draft ? { definition: JSON.parse(draft.definition), baseRevision: draft.base_revision, updatedAt: draft.updated_at, updatedBy: draft.updated_by } : null,
    applicationsByRevision: counts.results,
  });
}

/** Autosave: the builder sends its work as it goes. A draft may be unfinished, so it is only checked for size and shape. */
async function saveFormDraft(db: D1, s: Session, request: Request) {
  const text = await request.text();
  if (text.length > MAX_FORM_JSON) return json(413, { error: "tooLarge" });
  let b: { definition?: unknown; baseRevision?: number };
  try { b = JSON.parse(text); } catch { return json(400, { error: "invalid" }); }
  if (!b.definition || typeof b.definition !== "object" || !Array.isArray((b.definition as { steps?: unknown }).steps)) return json(400, { error: "invalid" });
  const at = nowIso();
  await db.prepare(`INSERT INTO form_draft (id, definition, base_revision, updated_at, updated_by) VALUES (1, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET definition = excluded.definition, base_revision = excluded.base_revision, updated_at = excluded.updated_at, updated_by = excluded.updated_by`)
    .bind(JSON.stringify(b.definition), Number(b.baseRevision) || 0, at, s.user.username).run();
  return json(200, { ok: true, updatedAt: at });
}

async function discardFormDraft(db: D1, s: Session) {
  await db.prepare("DELETE FROM form_draft WHERE id = 1").run();
  await audit(db, s, "form.discard", "", "Discarded the unpublished form changes");
  return json(200, { ok: true });
}

async function storeForm(db: D1, s: Session, definition: unknown, summary: string, action: string) {
  const d = sanitizeForm(definition);
  if (typeof d === "string") return json(422, { error: "invalidForm", detail: d });
  const max = await db.prepare("SELECT COALESCE(MAX(version), 0) AS v FROM form_versions").first<{ v: number }>();
  const version = (max?.v ?? 0) + 1;
  const at = nowIso();
  await db.batch([
    db.prepare("INSERT INTO form_versions (version, definition, summary, published_at, published_by) VALUES (?, ?, ?, ?, ?)").bind(version, JSON.stringify(d), summary, at, s.user.username),
    db.prepare("UPDATE site_state SET form_revision = ?, version = version + 1, updated_at = ? WHERE id = 1").bind(version, at),
    db.prepare("DELETE FROM form_draft WHERE id = 1"),
  ]);
  invalidateLive();
  await audit(db, s, action, `form v${version}`, summary);
  return json(200, { ok: true, revision: version, definition: d, publishedAt: at });
}

async function publishForm(db: D1, s: Session, request: Request) {
  const text = await request.text();
  if (text.length > MAX_FORM_JSON) return json(413, { error: "tooLarge" });
  let b: { definition?: unknown; baseRevision?: number; summary?: string };
  try { b = JSON.parse(text); } catch { return json(400, { error: "invalid" }); }
  const st = await db.prepare("SELECT form_revision FROM site_state WHERE id = 1").first<{ form_revision: number }>();
  if ((st?.form_revision ?? 0) !== (Number(b.baseRevision) || 0)) return json(409, { error: "conflict", revision: st?.form_revision ?? 0 });
  return storeForm(db, s, b.definition, String(b.summary ?? "Published the membership form").slice(0, 500), "form.publish");
}

async function formHistory(db: D1) {
  const [r, st] = await Promise.all([
    db.prepare("SELECT version, summary, published_at, published_by FROM form_versions ORDER BY version DESC LIMIT 50").all(),
    db.prepare("SELECT form_revision FROM site_state WHERE id = 1").first<{ form_revision: number }>(),
  ]);
  return json(200, { versions: r.results, live: st?.form_revision ?? 0 });
}

async function restoreForm(db: D1, s: Session, request: Request) {
  const b = await body<{ version?: number }>(request);
  const v = Number(b?.version);
  if (!Number.isInteger(v) || v < 0) return json(400, { error: "invalid" });
  let def: unknown = BUILT_IN_FORM;
  if (v > 0) {
    const row = await db.prepare("SELECT definition FROM form_versions WHERE version = ?").bind(v).first<{ definition: string }>();
    if (!row) return json(404, { error: "notFound" });
    def = JSON.parse(row.definition);
  }
  return storeForm(db, s, def, v > 0 ? `Restored form version ${v}` : "Restored the original form", "form.restore");
}

/* ---------- News ---------- */
const CATEGORIES = ["news", "announcements", "business", "trade_investment", "events", "delegations", "institutional"];
const ACTIVITIES = ["delegation", "conference", "networking", "business_forum", "other"];
const TOPICS = ["poland-philippines-cooperation", "doing-business-in-the-philippines", "doing-business-in-poland", "investment-opportunities", "networking-partnerships"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

type Loc = { en: string | null; pl: string | null };
const loc = (v: unknown, max: number): Loc => {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const f = (x: unknown) => (typeof x === "string" && x.trim() ? x.trim().slice(0, max) : null);
  return { en: f(o.en), pl: f(o.pl) };
};
type Block = { type: "p"; text: string } | { type: "ul"; items: string[] };
const blocks = (v: unknown): Block[] | null => {
  if (!Array.isArray(v)) return null;
  const out: Block[] = [];
  for (const b of v.slice(0, 200)) {
    if (b?.type === "p" && typeof b.text === "string" && b.text.trim()) out.push({ type: "p", text: b.text.trim().slice(0, 10_000) });
    else if (b?.type === "ul" && Array.isArray(b.items)) {
      const items = b.items.filter((i: unknown) => typeof i === "string" && i.trim()).map((i: string) => i.trim().slice(0, 2000)).slice(0, 100);
      if (items.length) out.push({ type: "ul", items });
    }
  }
  return out.length ? out : null;
};

/** Validates a news item from the admin app into the exact NewsItem shape the site renders. */
function cleanNews(raw: unknown, slug: string): Record<string, unknown> | string {
  if (!raw || typeof raw !== "object") return "shape";
  const r = raw as Record<string, unknown>;
  const title = loc(r.title, 300);
  if (!title.en) return "title";
  const bodyEn = blocks((r.body as Record<string, unknown> | undefined)?.en);
  if (!bodyEn) return "body";
  const bodyPl = blocks((r.body as Record<string, unknown> | undefined)?.pl);
  const excerpt = loc(r.excerpt, 600);
  if (!excerpt.en) {
    const first = bodyEn.find((b) => b.type === "p") as { text: string } | undefined;
    excerpt.en = first ? (first.text.length > 220 ? `${first.text.slice(0, 217).replace(/\s+\S*$/, "")}...` : first.text) : title.en;
  }
  const date = typeof r.date === "string" && DATE.test(r.date) ? r.date : nowIso().slice(0, 10);
  const category = CATEGORIES.includes(String(r.category)) ? String(r.category) : "news";
  const activity = r.activity && ACTIVITIES.includes(String(r.activity)) ? String(r.activity) : null;
  const eventStart = typeof r.eventStart === "string" && DATE.test(r.eventStart) ? r.eventStart : null;
  const eventEnd = typeof r.eventEnd === "string" && DATE.test(r.eventEnd) && eventStart && r.eventEnd >= eventStart ? r.eventEnd : null;
  const images = Array.isArray(r.images) ? r.images.slice(0, 40).filter((i) => i && typeof i.key === "string" && /^[a-z0-9/_.-]{1,200}$/i.test(i.key))
    .map((i) => ({ key: i.key as string, alt: loc(i.alt, 300) })) : [];
  if (!images.length) return "images";
  const topics = Array.isArray(r.topics) ? r.topics.filter((t) => TOPICS.includes(String(t))) : [];
  const hasPl = Boolean(title.pl && bodyPl);
  return {
    slug, date, category, activity, eventStart, eventEnd,
    location: typeof r.location === "string" && r.location.trim() ? r.location.trim().slice(0, 200) : null,
    title, excerpt, body: { en: bodyEn, pl: hasPl ? bodyPl : null },
    translationPl: hasPl ? "approved" : "missing", topics, images,
    sourceUrl: typeof r.sourceUrl === "string" ? r.sourceUrl.slice(0, 500) : "",
    ...(r.origin === "admin" ? { origin: "admin" } : {}),
  };
}

export function slugify(title: string) {
  const s = title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
  return s || "post";
}

async function listNews(db: D1) {
  const r = await db.prepare("SELECT slug, kind, status, data, created_at, updated_at, created_by, updated_by FROM news_posts ORDER BY updated_at DESC").all<Record<string, unknown> & { data: string | null }>();
  return json(200, { items: r.results.map((x) => ({ ...x, data: x.data ? JSON.parse(x.data) : null })) });
}

async function createNews(db: D1, s: Session, request: Request) {
  const b = await body<{ item?: unknown; reservedSlugs?: string[] }>(request);
  const title = (b?.item as { title?: { en?: string } } | undefined)?.title?.en;
  if (!b || !title) return json(422, { error: "title" });
  // Built-in slugs are sent by the app (it holds the built-in news), so a new post never shadows an article by accident.
  const reserved = new Set((Array.isArray(b.reservedSlugs) ? b.reservedSlugs : []).filter((x) => typeof x === "string"));
  const base = slugify(title);
  let slug = base;
  for (let i = 2; ; i++) {
    const taken = reserved.has(slug) || (await db.prepare("SELECT 1 AS x FROM news_posts WHERE slug = ?").bind(slug).first());
    if (!taken) break;
    slug = `${base}-${i}`;
  }
  const item = cleanNews({ ...(b.item as object), origin: "admin" }, slug);
  if (typeof item === "string") return json(422, { error: item });
  await db.prepare("INSERT INTO news_posts (slug, kind, status, data, created_at, updated_at, created_by, updated_by) VALUES (?, 'post', 'published', ?, ?, ?, ?, ?)")
    .bind(slug, JSON.stringify(item), nowIso(), nowIso(), s.user.username, s.user.username).run();
  await bump(db);
  await audit(db, s, "news.create", slug, String((item.title as Loc).en));
  return json(201, { ok: true, slug, item });
}

/** Edits a post, or saves an edit of a built-in article (kind "edit"), and publishes it. */
async function saveNews(db: D1, s: Session, slug: string, request: Request) {
  const b = await body<{ item?: unknown; builtIn?: boolean }>(request);
  if (!b) return json(400, { error: "invalid" });
  const cur = await db.prepare("SELECT kind FROM news_posts WHERE slug = ?").bind(slug).first<{ kind: string }>();
  if (!cur && !b.builtIn) return json(404, { error: "notFound" });
  const kind = cur?.kind === "post" ? "post" : "edit";
  const item = cleanNews({ ...(b.item as object), ...(kind === "post" ? { origin: "admin" } : {}) }, slug);
  if (typeof item === "string") return json(422, { error: item });
  await db.prepare(`INSERT INTO news_posts (slug, kind, status, data, created_at, updated_at, created_by, updated_by) VALUES (?, ?, 'published', ?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET kind = excluded.kind, status = 'published', data = excluded.data, updated_at = excluded.updated_at, updated_by = excluded.updated_by`)
    .bind(slug, kind, JSON.stringify(item), nowIso(), nowIso(), s.user.username, s.user.username).run();
  await bump(db);
  await audit(db, s, kind === "post" ? "news.update" : "news.edit-built-in", slug);
  return json(200, { ok: true, slug, item });
}

async function newsVisibility(db: D1, s: Session, slug: string, request: Request) {
  const b = await body<{ hidden?: boolean; builtIn?: boolean }>(request);
  if (!b || typeof b.hidden !== "boolean") return json(400, { error: "invalid" });
  const cur = await db.prepare("SELECT kind FROM news_posts WHERE slug = ?").bind(slug).first<{ kind: string }>();
  if (!cur) {
    if (!b.builtIn || !b.hidden) return json(404, { error: "notFound" });
    await db.prepare("INSERT INTO news_posts (slug, kind, status, data, created_at, updated_at, created_by, updated_by) VALUES (?, 'hide', 'hidden', NULL, ?, ?, ?, ?)")
      .bind(slug, nowIso(), nowIso(), s.user.username, s.user.username).run();
  } else if (cur.kind === "hide" && !b.hidden) {
    await db.prepare("DELETE FROM news_posts WHERE slug = ?").bind(slug).run();
  } else {
    await db.prepare("UPDATE news_posts SET status = ?, updated_at = ?, updated_by = ? WHERE slug = ?").bind(b.hidden ? "hidden" : "published", nowIso(), s.user.username, slug).run();
  }
  await bump(db);
  await audit(db, s, b.hidden ? "news.hide" : "news.show", slug);
  return json(200, { ok: true });
}

/** Deletes a post, or undoes an edit or a removal of a built-in article (it goes back to its original). */
async function deleteNews(db: D1, s: Session, slug: string) {
  const cur = await db.prepare("SELECT kind FROM news_posts WHERE slug = ?").bind(slug).first<{ kind: string }>();
  if (!cur) return json(404, { error: "notFound" });
  await db.prepare("DELETE FROM news_posts WHERE slug = ?").bind(slug).run();
  await bump(db);
  await audit(db, s, cur.kind === "post" ? "news.delete" : "news.revert", slug);
  return json(200, { ok: true });
}

/* ---------- Media ---------- */
async function listMedia(db: D1) {
  const r = await db.prepare("SELECT id, filename, alt, widths, w, h, bytes, created_at, created_by FROM media ORDER BY created_at DESC").all<Record<string, unknown> & { widths: string }>();
  return json(200, { items: r.results.map((m) => ({ ...m, widths: JSON.parse(m.widths) })) });
}

const WIDTHS = [480, 960, 1600];
async function uploadMedia(db: D1, env: SiteEnv, s: Session, request: Request) {
  if (!env.MEDIA) return json(503, { error: "storage" });
  const form = await request.formData().catch(() => null);
  if (!form) return json(400, { error: "invalid" });
  const w = Number(form.get("w"));
  const h = Number(form.get("h"));
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 || w > 10000 || h > 10000) return json(422, { error: "size" });
  const files: { width: number; buf: ArrayBuffer }[] = [];
  for (const width of WIDTHS) {
    const f = form.get(`w${width}`);
    if (!f || typeof f === "string") continue;
    const buf = await (f as Blob).arrayBuffer();
    const head = new Uint8Array(buf.slice(0, 12));
    const isWebp = String.fromCharCode(...head.slice(0, 4)) === "RIFF" && String.fromCharCode(...head.slice(8, 12)) === "WEBP";
    if (!isWebp || buf.byteLength > 5_000_000) return json(422, { error: "format" });
    files.push({ width, buf });
  }
  if (!files.length) return json(422, { error: "missing" });
  const id = crypto.randomUUID();
  for (const f of files) {
    await env.MEDIA.put(`media/${id}-${f.width}.webp`, f.buf, { httpMetadata: { contentType: "image/webp", cacheControl: "public, max-age=31536000, immutable" } });
  }
  const widths = files.map((f) => f.width).sort((a, b) => a - b);
  const filename = String(form.get("filename") || "").slice(0, 200);
  const alt = String(form.get("alt") || "").slice(0, 300);
  const bytes = files.reduce((n, f) => n + f.buf.byteLength, 0);
  await db.prepare("INSERT INTO media (id, filename, alt, widths, w, h, bytes, created_at, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, filename, alt, JSON.stringify(widths), w, h, bytes, nowIso(), s.user.username).run();
  await bump(db);
  await audit(db, s, "media.upload", `media/${id}`, filename);
  return json(201, { ok: true, item: { id, key: `media/${id}`, filename, alt, widths, w, h, bytes } });
}

async function deleteMedia(db: D1, env: SiteEnv, s: Session, id: string) {
  const row = await db.prepare("SELECT widths, filename FROM media WHERE id = ?").bind(id).first<{ widths: string; filename: string }>();
  if (!row) return json(404, { error: "notFound" });
  if (env.MEDIA) await env.MEDIA.delete((JSON.parse(row.widths) as number[]).map((w) => `media/${id}-${w}.webp`));
  await db.prepare("DELETE FROM media WHERE id = ?").bind(id).run();
  await bump(db);
  await audit(db, s, "media.delete", `media/${id}`, row.filename);
  return json(200, { ok: true });
}

async function listAudit(db: D1) {
  const r = await db.prepare("SELECT at, username, action, target, detail FROM admin_audit ORDER BY id DESC LIMIT 200").all();
  return json(200, { items: r.results });
}

// Re-exported for the tests.
export { readCookie, SESSION_COOKIE, sha256hex };
