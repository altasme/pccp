// Request routing shared by the production Worker (worker/index.ts) and the preview Worker (preview-worker/index.js).
// Order: public form API, admin API, admin app, then the website (rendered from published content once there is any).
// A null return means "serve the built file", which each host does its own way.
import { handleAdmin, isAdminApi } from "./admin";
import { handleApi, isApi } from "./api";
import { handleSite } from "./site";
import type { AssetReader, SiteEnv } from "./types";

/** The admin app may show images the editor has just picked (blob: URLs) and talks only to this origin. */
export const ADMIN_CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:",
  "connect-src 'self'", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
].join("; ");

export const isAdminApp = (url: URL) => url.pathname === "/admin" || url.pathname.startsWith("/admin/");

function adminHeaders(res: Response, html: boolean): Response {
  const r = new Response(res.body, res);
  r.headers.set("Content-Security-Policy", ADMIN_CSP);
  r.headers.set("X-Robots-Tag", "noindex, nofollow");
  r.headers.set("X-Frame-Options", "DENY");
  r.headers.set("Referrer-Policy", "same-origin");
  if (html) r.headers.set("Cache-Control", "no-store");
  return r;
}

export type Fetcher = (path: string) => Promise<Response | null>;

/**
 * Routes one request. `read` returns a built text file; `fetchAsset` returns a built file as a response (used for the
 * admin app). Returns null when the host should serve the request from the built files itself.
 */
export async function route(request: Request, env: SiteEnv, read: AssetReader, fetchAsset: Fetcher): Promise<Response | null> {
  const url = new URL(request.url);
  if (isApi(url)) return handleApi(request, env as Parameters<typeof handleApi>[1]);
  if (isAdminApi(url)) return handleAdmin(request, env);
  if (isAdminApp(url)) {
    if (url.pathname === "/admin") return Response.redirect(`${url.origin}/admin/`, 301);
    const isFile = /\.[a-z0-9]+$/i.test(url.pathname);
    // The admin is a single-page app: every route without a file extension is its index.html.
    const res = await fetchAsset(isFile ? url.pathname : "/admin/index.html");
    if (!res) return new Response("Not found", { status: 404 });
    return adminHeaders(res, !isFile);
  }
  return handleSite(request, env, read);
}
