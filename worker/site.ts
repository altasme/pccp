// Serves the public website from content published in the admin panel.
//
// Until PCCP publishes anything (site_state.version = 0) this does nothing and the prerendered files in dist/ are
// served as they are. After the first publish, every /en and /pl page is rendered here with the edge renderer
// (src/entry-server.tsx) and the published content, inside the prerendered page's own HTML shell, so scripts, styles
// and hydration stay exactly as built. Client-side navigation fetches loader data, which is rendered here too.
import { withHeroPreload } from "../shared/hero-preload.mjs";
import { sanitizeForm } from "../src/lib/form-schema";
import * as edge from "../dist-worker/entry-server.js";
import type { NewsOverlay, SiteContent } from "../src/content/runtime";
import type { NewsItem } from "../src/content/types";
import type { AssetReader, SiteEnv } from "./types";

type Live = { version: number; content: SiteContent; news: NewsOverlay; checkedAt: number };
let live: Live | null = null;
const CHECK_MS = 2000; // how long an isolate trusts its copy of the live version before asking D1 again
const pageCache = new Map<string, { status: number; html: string }>();
const PAGE_CACHE_MAX = 300;

/** The live version, content and news, read from D1 and kept per isolate until the version changes. */
export async function getLive(env: SiteEnv, force = false): Promise<Live> {
  const now = Date.now();
  if (!env.DB) return { version: 0, content: { v: 0 }, news: { posts: [], hidden: [] }, checkedAt: now };
  if (live && !force && now - live.checkedAt < CHECK_MS) return live;
  const state = await env.DB.prepare("SELECT version, content_version, form_revision FROM site_state WHERE id = 1").first<{ version: number; content_version: number; form_revision: number }>()
    .catch(() => null);
  const version = state?.version ?? 0;
  if (live && live.version === version) { live.checkedAt = now; return live; }
  let content: SiteContent = { v: version };
  if (version > 0) {
    const [row, media, posts, form] = await Promise.all([
      state!.content_version > 0
        ? env.DB.prepare("SELECT content FROM site_content WHERE version = ?").bind(state!.content_version).first<{ content: string }>()
        : Promise.resolve(null),
      env.DB.prepare("SELECT id, widths, w, h FROM media").all<{ id: string; widths: string; w: number; h: number }>(),
      env.DB.prepare("SELECT slug, status, data FROM news_posts").all<{ slug: string; status: string; data: string | null }>(),
      state!.form_revision > 0
        ? env.DB.prepare("SELECT definition FROM form_versions WHERE version = ?").bind(state!.form_revision).first<{ definition: string }>()
        : Promise.resolve(null),
    ]);
    const def = form ? sanitizeForm(JSON.parse(form.definition)) : null;
    const parsed = row ? (JSON.parse(row.content) as Omit<SiteContent, "v">) : {};
    content = {
      v: version, i18n: parsed.i18n, data: parsed.data, images: parsed.images,
      ...(def && typeof def === "object" ? { form: { revision: state!.form_revision, definition: def } } : {}),
      media: Object.fromEntries(media.results.map((m) => [`media/${m.id}`, { widths: JSON.parse(m.widths) as number[], w: m.w, h: m.h, ratio: m.w / m.h }])),
    };
    const news: NewsOverlay = { posts: [], hidden: [] };
    for (const p of posts.results) {
      if (p.status === "hidden") news.hidden.push(p.slug);
      else if (p.data) news.posts.push(JSON.parse(p.data) as NewsItem);
    }
    live = { version, content, news, checkedAt: now };
  } else {
    live = { version: 0, content, news: { posts: [], hidden: [] }, checkedAt: now };
  }
  pageCache.clear();
  return live;
}

// Only plain site paths reach the renderer: a locale and up to three lowercase slug segments. Anything else (encoded
// characters, long or deeply nested paths) falls through to Static Assets, which serves files, redirects and the 404
// page. This also keeps crafted paths away from React Router's path matching (advisory GHSA-x8j4-g9rr-8j87).
const LOCALE_PAGE = /^\/(en|pl)(\/[a-z0-9-]{1,140}){0,3}\/?$/;
const html = (body: string, status = 200) =>
  new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate" } });

/** Embeds JSON in a script element without letting its text close the element. */
const safeJson = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

function assemble(shell: string, r: { head: string; html: string; htmlAttributes: string }, l: Live): string {
  let out = shell
    .replace(/<title data-rh="true">[\s\S]*?<\/title>/g, "")
    .replace(/<(meta|link)\b[^>]*data-rh="true"[^>]*>/g, "")
    .replace(/<script\b[^>]*data-rh="true"[^>]*>[\s\S]*?<\/script>/g, "");
  out = out.replace(/<html\b[^>]*>/, `<html ${r.htmlAttributes}>`);
  out = out.replace("<head>", `<head>${r.head}`);
  // The browser applies the same content before hydrating (src/content/boot.ts). News is not needed there: pages get
  // it through loader data.
  const content: SiteContent = { ...l.content };
  out = out.replace("</head>", `<script id="pccp-content" type="application/json">${safeJson({ content })}</script></head>`);
  out = out.replace(/<div id="root" data-server-rendered="true">[\s\S]*?<\/div>\s*(?=<script>window\.__VITE_REACT_SSG_HASH__)/,
    () => `<div id="root" data-server-rendered="true">${r.html}</div>\n`);
  out = out.replace(/window\.__VITE_REACT_SSG_HASH__ = '[^']*'/, `window.__VITE_REACT_SSG_HASH__ = 'c${l.version}'`);
  return withHeroPreload(out);
}

async function shellFor(path: string, read: AssetReader): Promise<string | null> {
  const own = await read(`${path}index.html`);
  if (own) return own;
  const m = path.match(/^\/(en|pl)\/news\/[^/]+\/$/);
  if (m && edge.articleShellSlug) {
    const s = await read(`/${m[1]}/news/${edge.articleShellSlug}/index.html`);
    if (s) return s;
  }
  const loc = path.startsWith("/pl/") ? "pl" : "en";
  return (await read(`/${loc}/404/index.html`)) ?? (await read(`/${loc}/404.html`));
}

/**
 * Handles a public request when published content exists. Returns null when the request is not one this module
 * renders (the caller then serves the built file), so before the first publish the site behaves exactly as built.
 */
export async function handleSite(request: Request, env: SiteEnv, read: AssetReader): Promise<Response | null> {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const url = new URL(request.url);
  const path = decodeURIComponent(url.pathname);

  if (path.startsWith("/media/")) return serveMedia(path.slice(1), env);

  const l = await getLive(env);
  if (l.version === 0) return null;

  // Loader data for client-side navigation (vite-react-ssg's static loader protocol, keyed by this content version).
  const mf = path.match(/^\/static-loader-data-manifest-c(\d+)\.json$/);
  if (mf) {
    const manifest: Record<string, string> = {};
    for (const p of edge.paths(l.news)) {
      const file = `static-loader-data/c${l.version}${p.path}.json`;
      manifest[p.path] = file;
      manifest[`${p.path}/`] = file;
    }
    for (const loc of ["en", "pl"]) manifest[`/${loc}/404`] = `static-loader-data/c${l.version}/${loc}/404.json`;
    return new Response(JSON.stringify(manifest), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-cache" } });
  }
  const ld = path.match(/^\/static-loader-data\/c(\d+)(\/.*)\.json$/);
  if (ld) {
    const data = await edge.loaderData(`${url.origin}${ld[2]}`, l.content, l.news);
    if (!data) return new Response("{}", { status: 404, headers: { "Content-Type": "application/json" } });
    return new Response(JSON.stringify(data), { headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-cache" } });
  }

  if (path === "/sitemap.xml") return sitemap(url.origin, l);

  if (!LOCALE_PAGE.test(path) || /\.[a-z0-9]+$/i.test(path)) return null;
  if (!path.endsWith("/")) return Response.redirect(`${url.origin}${path}/${url.search}`, 301);

  const key = `${l.version}|${path}`;
  const hit = pageCache.get(key);
  if (hit) return html(request.method === "HEAD" ? "" : hit.html, hit.status);

  const r = await edge.render(`${url.origin}${path}`, l.content, l.news);
  if (r.kind === "redirect") return Response.redirect(new URL(r.location, url.origin).toString(), r.status);
  const shell = await shellFor(r.status === 404 ? `/${path.split("/")[1]}/404/` : path, read);
  if (!shell) return null;
  const body = assemble(shell, r, l);
  if (pageCache.size >= PAGE_CACHE_MAX) pageCache.delete(pageCache.keys().next().value as string);
  pageCache.set(key, { status: r.status, html: body });
  return html(request.method === "HEAD" ? "" : body, r.status);
}

async function serveMedia(key: string, env: SiteEnv): Promise<Response> {
  if (!env.MEDIA || !/^media\/[a-z0-9-]+-\d+\.webp$/.test(key)) return new Response("Not found", { status: 404 });
  const obj = await env.MEDIA.get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", ETag: obj.httpEtag, "X-Content-Type-Options": "nosniff" },
  });
}

function sitemap(origin: string, l: Live): Response {
  const site = origin.includes("workers.dev") ? origin : "https://pccp.ph";
  const urls = edge.paths(l.news).map((p) => `<url><loc>${site}${p.path}/</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ""}</url>`);
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}

/** Lets the admin API clear this isolate's copy right after a publish, so the editor sees the change at once. */
export function invalidateLive() { live = null; pageCache.clear(); }
