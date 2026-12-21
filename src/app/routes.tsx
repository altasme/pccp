import type { RouteRecord } from "vite-react-ssg";
import LocaleLayout, { type LayoutData } from "../components/layout/LocaleLayout";
import { getHistory, getLeadership } from "../content/getContent";
import { TRADE_PAGES } from "../content/pages/trade";
import { LOCALES, type Locale } from "../content/types";
import { getNewsSlugs } from "../content/getContent";
import { DetectedLayout, NotFoundPage } from "../pages/public/NotFound";
import { RootGate } from "../pages/public/RootGate";

async function layoutLoader(): Promise<LayoutData> {
  const [h, l] = await Promise.all([getHistory(), getLeadership()]);
  return { hasHistory: h.length > 0, hasLeadership: l.length > 0 };
}

/** Every fixed route exists under /en and /pl and is prerendered at build time. News articles are prerendered from content. */
/** Every page is its own chunk, so the first visit only downloads the shell plus the page being viewed. */
function localeRoutes(locale: Locale): RouteRecord {
  return {
    path: locale,
    element: <LocaleLayout locale={locale} />,
    entry: "src/components/layout/LocaleLayout.tsx",
    loader: layoutLoader,
    children: [
      { index: true, lazy: async () => { const m = await import("../pages/public/Home"); return { Component: m.Component, loader: m.loader }; } },
      { path: "about", lazy: async () => { const m = await import("../pages/public/About"); return { Component: m.Overview, loader: m.overviewLoader }; } },
      { path: "about/mission-vision", lazy: async () => { const m = await import("../pages/public/About"); return { Component: m.MissionVision, loader: m.mvLoader }; } },
      { path: "about/goals", lazy: async () => { const m = await import("../pages/public/About"); return { Component: m.Goals, loader: m.goalsLoader }; } },
      { path: "about/history", lazy: async () => { const m = await import("../pages/public/About"); return { Component: m.History, loader: m.historyLoader }; } },
      { path: "about/leadership", lazy: async () => { const m = await import("../pages/public/About"); return { Component: m.Leadership, loader: m.leadershipLoader }; } },
      { path: "membership", lazy: async () => { const m = await import("../pages/public/Membership"); return { Component: m.Membership, loader: m.loader }; } },
      { path: "membership/apply", lazy: async () => { const m = await import("../pages/public/Membership"); return { Component: m.Apply, loader: m.applyLoader }; } },
      { path: "trade-investment", lazy: async () => { const m = await import("../pages/public/Trade"); return { Component: m.TradeIndex }; } },
      ...TRADE_PAGES.map((p) => ({
        path: `trade-investment/${p.slug}`,
        lazy: async () => { const m = await import("../pages/public/Trade"); return { Component: () => <m.TradePage slug={p.slug} />, loader: m.tradeLoader(p.slug) }; },
      })),
      { path: "events", lazy: async () => { const m = await import("../pages/public/Events"); return { Component: m.Events, loader: m.loader }; } },
      { path: "news", lazy: async () => { const m = await import("../pages/public/News"); return { Component: m.NewsList, loader: m.listLoader }; } },
      {
        path: "news/:slug",
        getStaticPaths: async () => (await getNewsSlugs()).map((s) => `news/${s}`),
        lazy: async () => { const m = await import("../pages/public/News"); return { Component: m.Article, loader: m.articleLoader }; },
      },
      { path: "contact", lazy: async () => { const m = await import("../pages/public/Contact"); return { Component: m.Contact }; } },
      { path: "privacy", lazy: async () => { const m = await import("../pages/public/Privacy"); return { Component: m.Privacy, loader: m.loader }; } },
      { path: "404", Component: NotFoundPage },
      { path: "*", Component: NotFoundPage },
    ],
  };
}

export const routes: RouteRecord[] = [
  {
    path: "/",
    entry: "src/pages/public/RootGate.tsx",
    children: [
      { index: true, Component: RootGate },
      ...LOCALES.map(localeRoutes),
      // Unprefixed unknown URLs. /404 is prerendered and copied to dist/404.html by scripts/postbuild.mjs.
      { path: "404", element: <DetectedLayout />, entry: "src/pages/public/NotFound.tsx", loader: layoutLoader, children: [{ index: true, Component: NotFoundPage }] },
      { path: "*", element: <DetectedLayout />, loader: layoutLoader, children: [{ index: true, Component: NotFoundPage }] },
    ],
  },
];
