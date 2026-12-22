// Website API, shared by the production Worker (worker/index.ts) and the temporary preview Worker.
//   POST /api/membership-applications           store a new application (status "new", payment "awaiting")
//   POST /api/membership-applications/payment   the applicant reports their bank transfer
//   POST /api/membership-applications/status    the applicant reopens their saved application to pay later
// They validate with the same rules as the form (src/lib/membership-form.ts) and write to D1 (binding DB). The only
// read is "status", which needs the application's one-time token and returns its reference and payment state alone.
import {
  API_PATH, HONEYPOT, MEMBERSHIP_FEE_CENTAVOS, MIN_FILL_MS, PAYMENT_API_PATH, STATUS_API_PATH,
  normalize, normalizePayment, shortRef, validate, validatePayment,
} from "../src/lib/membership-form";

export interface ApiEnv { DB?: D1Like }
type Stmt = { run(): Promise<{ meta?: { changes?: number } } | unknown>; first<T>(): Promise<T | null> };
type D1Like = { prepare(q: string): { bind(...v: unknown[]): Stmt } };

const FORM_VERSION = 2;
const MAX_BODY = 40_000;
const RATE_LIMIT_PER_HOUR = 5;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

async function sha256(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function token() {
  const b = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const strip = (p: string) => p.replace(/\/$/, "");
export function isApi(url: URL) { const p = strip(url.pathname); return p === API_PATH || p === PAYMENT_API_PATH || p === STATUS_API_PATH; }

async function readBody(request: Request, isForm: boolean): Promise<Record<string, unknown> | Response> {
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return json(413, { ok: false, error: "tooLarge" });
    return isForm ? Object.fromEntries(new URLSearchParams(text)) : JSON.parse(text);
  } catch { return json(400, { ok: false, error: "invalid" }); }
}

export async function handleApi(request: Request, env: ApiEnv): Promise<Response> {
  const url = new URL(request.url);
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return json(403, { ok: false, error: "origin" });
  const p = strip(url.pathname);
  return p === PAYMENT_API_PATH ? reportPayment(request, env) : p === STATUS_API_PATH ? status(request, env) : apply(request, env, url);
}

async function apply(request: Request, env: ApiEnv, url: URL): Promise<Response> {
  const isForm = !(request.headers.get("Content-Type") || "").includes("application/json");
  const raw = await readBody(request, isForm);
  if (raw instanceof Response) return raw;

  const locale = raw.locale === "pl" ? "pl" : "en";
  // The anchor lets the static page show a message with CSS :target, so the result is visible even without JavaScript.
  const back = (q: string) => Response.redirect(`${url.origin}/${locale}/membership/apply/?${q}#application-${q.startsWith("sent") ? "sent" : "error"}`, 303);
  const fail = (status: number, error: string, extra: object = {}) => (isForm ? back(`error=${error}`) : json(status, { ok: false, error, ...extra }));

  // Bot traps: a filled honeypot or an impossibly fast submission is answered as if it worked, and nothing is stored.
  const started = Number(raw.startedAt);
  if (raw[HONEYPOT] || (Number.isFinite(started) && started > 0 && Date.now() - started < MIN_FILL_MS)) {
    return isForm ? back("sent=1") : json(200, { ok: true, id: crypto.randomUUID(), reference: "PCCP-00000000", token: "" });
  }

  const app = normalize(raw);
  const errors = validate(app);
  if (Object.keys(errors).length) return fail(422, "validation", { errors });
  if (!env.DB) return fail(503, "unavailable");

  const ip = request.headers.get("CF-Connecting-IP") || "";
  const day = new Date().toISOString().slice(0, 10);
  const ipHash = ip ? await sha256(`${ip}|${day}|pccp-membership`) : null;
  if (ipHash) {
    const since = new Date(Date.now() - 3600_000).toISOString();
    const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM membership_applications WHERE ip_hash = ? AND created_at > ?").bind(ipHash, since).first<{ n: number }>();
    if (row && row.n >= RATE_LIMIT_PER_HOUR) return fail(429, "rateLimited");
  }

  const id = crypto.randomUUID();
  const reference = shortRef(id);
  const payToken = token();
  try {
    await env.DB.prepare(
      `INSERT INTO membership_applications (id, reference, created_at, status, locale, membership_type, full_name, email, organization,
        fee_centavos, data, form_version, payment_status, payment_token_hash, ip_hash, user_agent)
       VALUES (?, ?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?, 'awaiting', ?, ?, ?)`,
    ).bind(
      id, reference, new Date().toISOString(), locale, app.membershipType, app.fullName, app.email, app.organization,
      MEMBERSHIP_FEE_CENTAVOS, JSON.stringify(app), FORM_VERSION, await sha256(payToken), ipHash, (request.headers.get("User-Agent") || "").slice(0, 300),
    ).run();
  } catch {
    return fail(503, "unavailable");
  }
  return isForm ? back(`sent=${encodeURIComponent(reference)}`) : json(201, { ok: true, id, reference, token: payToken });
}

/** Pay later: the applicant's link carries the application id and its token; this returns what the payment screen
 *  needs (reference, fee, payment state, first name for the greeting) and nothing else of the application. */
async function status(request: Request, env: ApiEnv): Promise<Response> {
  const raw = await readBody(request, false);
  if (raw instanceof Response) return raw;
  const id = typeof raw.id === "string" ? raw.id : "";
  const tok = typeof raw.token === "string" ? raw.token : "";
  if (!/^[0-9a-f-]{36}$/.test(id) || tok.length < 20 || tok.length > 64) return json(403, { ok: false, error: "forbidden" });
  if (!env.DB) return json(503, { ok: false, error: "unavailable" });
  try {
    const row = await env.DB.prepare(
      "SELECT reference, fee_centavos, payment_status, status, email FROM membership_applications WHERE id = ? AND payment_token_hash = ?",
    ).bind(id, await sha256(tok)).first<{ reference: string; fee_centavos: number; payment_status: string; status: string; email: string }>();
    if (!row) return json(403, { ok: false, error: "forbidden" });
    return json(200, { ok: true, reference: row.reference, feeCentavos: row.fee_centavos, paymentStatus: row.payment_status, withdrawn: row.status === "archived" || row.status === "declined", email: row.email });
  } catch {
    return json(503, { ok: false, error: "unavailable" });
  }
}

async function reportPayment(request: Request, env: ApiEnv): Promise<Response> {
  if (!(request.headers.get("Content-Type") || "").includes("application/json")) return json(415, { ok: false, error: "invalid" });
  const raw = await readBody(request, false);
  if (raw instanceof Response) return raw;
  const id = typeof raw.id === "string" ? raw.id : "";
  const tok = typeof raw.token === "string" ? raw.token : "";
  if (!/^[0-9a-f-]{36}$/.test(id) || tok.length < 20) return json(403, { ok: false, error: "forbidden" });
  const report = normalizePayment(raw);
  const errors = validatePayment(report);
  if (Object.keys(errors).length) return json(422, { ok: false, error: "validation", errors });
  if (!env.DB) return json(503, { ok: false, error: "unavailable" });
  try {
    const r = (await env.DB.prepare(
      `UPDATE membership_applications SET payment_status = 'reported', payment_reported_at = ?, payment_date = ?, payment_reference = ?, payment_payer = ?
       WHERE id = ? AND payment_token_hash = ? AND payment_status IN ('awaiting', 'reported')`,
    ).bind(new Date().toISOString(), report.paidOn, report.bankReference, report.payerName || null, id, await sha256(tok)).run()) as { meta?: { changes?: number } };
    if (!r?.meta?.changes) return json(403, { ok: false, error: "forbidden" });
  } catch {
    return json(503, { ok: false, error: "unavailable" });
  }
  return json(200, { ok: true });
}
