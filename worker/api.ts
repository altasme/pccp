// Website API, shared by the production Worker (worker/index.ts) and the temporary preview Worker.
// One endpoint: POST /api/membership-applications. It validates with the same rules as the form and stores the
// application in D1 (binding DB) with status "new" for the future admin panel. There is no read endpoint: nothing
// stored here can be fetched from the public website.
import { API_PATH, HONEYPOT, MIN_FILL_MS, normalize, validate } from "../src/lib/membership-form";

export interface ApiEnv { DB?: D1Like }
type D1Like = { prepare(q: string): { bind(...v: unknown[]): { run(): Promise<unknown>; first<T>(): Promise<T | null> } } };

const FORM_VERSION = 1;
const MAX_BODY = 40_000;
const RATE_LIMIT_PER_HOUR = 5;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });

async function sha256(s: string) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function isApi(url: URL) { return url.pathname === API_PATH || url.pathname === API_PATH + "/"; }

export async function handleApi(request: Request, env: ApiEnv): Promise<Response> {
  const url = new URL(request.url);
  if (request.method !== "POST") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST" } });
  const origin = request.headers.get("Origin");
  if (origin && origin !== url.origin) return json(403, { ok: false, error: "origin" });

  const type = request.headers.get("Content-Type") || "";
  const isForm = !type.includes("application/json");
  let raw: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY) return json(413, { ok: false, error: "tooLarge" });
    raw = isForm ? Object.fromEntries(new URLSearchParams(text)) : JSON.parse(text);
  } catch { return json(400, { ok: false, error: "invalid" }); }

  const locale = raw.locale === "pl" ? "pl" : "en";
  // The anchor lets the static page show a message with CSS :target, so the result is visible even without JavaScript.
  const back = (q: string) => Response.redirect(`${url.origin}/${locale}/membership/apply/?${q}#application-${q.startsWith("sent") ? "sent" : "error"}`, 303);
  const fail = (status: number, error: string, extra: object = {}) => (isForm ? back(`error=${error}`) : json(status, { ok: false, error, ...extra }));

  // Bot traps: a filled honeypot or an impossibly fast submission is answered as if it worked, and nothing is stored.
  const started = Number(raw.startedAt);
  if (raw[HONEYPOT] || (Number.isFinite(started) && Date.now() - started < MIN_FILL_MS)) return isForm ? back("sent=1") : json(200, { ok: true });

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
  try {
    await env.DB.prepare(
      "INSERT INTO membership_applications (id, created_at, status, locale, full_name, email, organization, data, form_version, ip_hash, user_agent) VALUES (?, ?, 'new', ?, ?, ?, ?, ?, ?, ?, ?)",
    ).bind(id, new Date().toISOString(), locale, app.fullName, app.email, app.organization, JSON.stringify(app), FORM_VERSION, ipHash, (request.headers.get("User-Agent") || "").slice(0, 300)).run();
  } catch {
    return fail(503, "unavailable");
  }
  return isForm ? back("sent=1") : json(201, { ok: true, id });
}
