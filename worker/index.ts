// Production Worker: the form API, the admin API and app, and the website. Pages are the prerendered files until PCCP
// publishes from the admin panel; after that they are rendered on the edge with the published content (worker/site.ts).
import { route } from "./serve";
import type { SiteEnv } from "./types";

interface Env extends SiteEnv { ASSETS: { fetch(r: Request | string): Promise<Response> } }

const SECURITY: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN", // the admin's form builder previews the Apply page in a frame
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Strict-Transport-Security": "max-age=31536000",
  "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; frame-ancestors 'self'; base-uri 'self'; form-action 'self'",
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = new URL(request.url).origin;
    const asset = async (path: string) => {
      const r = await env.ASSETS.fetch(new Request(`${origin}${path}`));
      return r.ok ? r : null;
    };
    // Static Assets serves directories without "index.html" (it redirects the long form).
    const read = async (path: string) => (await asset(path.replace(/index\.html$/, "")))?.text() ?? null;
    const res = await route(request, env, read, asset);
    if (!res) return env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(SECURITY)) if (!out.headers.has(k)) out.headers.set(k, v);
    return out;
  },
};
