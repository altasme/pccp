// Edge renderer, bundled for the Worker by vite.worker.config.ts (npm run build:worker). worker/site.ts calls it to
// render pages from content published in the admin panel. It uses the same routes, loaders and components as the
// prerender, so a page rendered here is identical to the prerendered one except for the published content.
import { renderToString } from "react-dom/server";
import { HelmetProvider, type HelmetServerState } from "react-helmet-async";
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from "react-router-dom/server";
import { routes } from "./app/routes";
import { NEWS } from "./content/news";
import { TRADE_PAGES } from "./content/pages/trade";
import { applyContent, type NewsOverlay, type SiteContent } from "./content/runtime";
import { LOCALES } from "./content/types";

export type RenderResult =
  | { kind: "page"; status: number; html: string; head: string; htmlAttributes: string }
  | { kind: "redirect"; status: number; location: string };

let appliedKey = "";
/** Applies content once per content version (the isolate keeps it between requests). */
function ensure(content: SiteContent, news: NewsOverlay) {
  const key = String(content.v);
  if (key === appliedKey) return;
  applyContent(content, news);
  appliedKey = key;
}

async function query(url: string) {
  const handler = createStaticHandler(routes as Parameters<typeof createStaticHandler>[0]);
  const ctx = await handler.query(new Request(url));
  return { handler, ctx };
}

export async function render(url: string, content: SiteContent, news: NewsOverlay): Promise<RenderResult> {
  ensure(content, news);
  const { handler, ctx } = await query(url);
  if (ctx instanceof Response) return { kind: "redirect", status: ctx.status, location: ctx.headers.get("Location") ?? "/" };
  const router = createStaticRouter(handler.dataRoutes, ctx);
  const helmetContext: { helmet?: HelmetServerState } = {};
  const html = renderToString(
    <HelmetProvider context={helmetContext}>
      <StaticRouterProvider router={router} context={ctx} />
    </HelmetProvider>,
  );
  const h = helmetContext.helmet;
  const head = h ? [h.title.toString(), h.meta.toString(), h.link.toString(), h.script.toString()].join("") : "";
  const notFound = ctx.matches.some((m) => m.route.path === "*" || m.route.path === "404");
  return { kind: "page", status: notFound ? 404 : ctx.statusCode, html, head, htmlAttributes: h ? h.htmlAttributes.toString() : "" };
}

/** Loader data for client-side navigation: the same JSON vite-react-ssg writes to static-loader-data/ at build time. */
export async function loaderData(url: string, content: SiteContent, news: NewsOverlay): Promise<Record<string, unknown> | null> {
  ensure(content, news);
  const { ctx } = await query(url);
  if (ctx instanceof Response) return null;
  return ctx.loaderData;
}

/** Every public path, without the trailing slash, for the sitemap and the loader-data manifest. */
export function paths(news: NewsOverlay): { path: string; lastmod?: string }[] {
  const fixed = ["", "about", "about/mission-vision", "about/goals", "about/history", "about/leadership", "membership", "membership/apply",
    "trade-investment", ...TRADE_PAGES.map((p) => `trade-investment/${p.slug}`), "events", "news", "contact", "privacy"];
  const items = withOverlay(news);
  const out: { path: string; lastmod?: string }[] = [];
  for (const l of LOCALES) {
    for (const p of fixed) out.push({ path: p ? `/${l}/${p}` : `/${l}` });
    for (const n of items) out.push({ path: `/${l}/news/${n.slug}`, lastmod: n.date });
  }
  return out;
}

function withOverlay(news: NewsOverlay) {
  const { posts, hidden } = news;
  const by = new Map(NEWS.map((n) => [n.slug, n] as const));
  for (const p of posts) by.set(p.slug, p);
  const gone = new Set(hidden);
  return [...by.values()].filter((n) => !gone.has(n.slug));
}

/** A prerendered article whose HTML shell (scripts and styles) fits any article, including new posts. */
export const articleShellSlug = NEWS[0]?.slug ?? null;
export const builtInSlugs = NEWS.map((n) => n.slug);
