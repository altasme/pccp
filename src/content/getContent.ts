// The only place components obtain content. Phase 1 returns the static modules; Phase 2 swaps CONTENT_SOURCE to "api"
// and replaces these function bodies. Function signatures are async from day one so no page has to change.
import { CONTENT_SOURCE } from "./site";
import { GOALS, MISSION, OVERVIEW, PROMISE, VISION } from "./pages/about";
import { HISTORY } from "./pages/history";
import { LEADERSHIP } from "./pages/leadership";
import { MEMBERSHIP_BENEFITS, MEMBERSHIP_CATEGORIES } from "./pages/membership";
import { PRIVACY, PRIVACY_VERSION } from "./pages/privacy";
import type { ActivityType, NewsItem, NewsSummary, TradeSlug } from "./types";

// The news data is a separate chunk: it loads only when a page that lists news needs it.
const loadNews = async () => (await import("./news")).NEWS;

function assertStatic() {
  if (CONTENT_SOURCE !== "static") throw new Error("CONTENT_SOURCE api is a Phase 2 feature and is not implemented in Phase 1.");
}

export const byDateDesc = (a: NewsItem, b: NewsItem) => (b.eventStart ?? b.date).localeCompare(a.eventStart ?? a.date) || b.date.localeCompare(a.date);

export async function getAbout() {
  assertStatic();
  return { overview: OVERVIEW, promise: PROMISE, mission: MISSION, vision: VISION };
}
export async function getGoals() { assertStatic(); return [...GOALS].sort((a, b) => a.order - b.order); }
export async function getHistory() { assertStatic(); return [...HISTORY].sort((a, b) => a.order - b.order); }
export async function getLeadership() { assertStatic(); return [...LEADERSHIP].sort((a, b) => a.order - b.order); }
export async function getMembership() { assertStatic(); return { categories: MEMBERSHIP_CATEGORIES, benefits: MEMBERSHIP_BENEFITS }; }
export async function getPrivacy() { assertStatic(); return { sections: PRIVACY, version: PRIVACY_VERSION }; }

export function toSummary(n: NewsItem): NewsSummary {
  const text = [n.title.en, n.excerpt.en, ...(n.body.en ?? []).flatMap((b) => (b.type === "p" ? [b.text] : b.items))].join(" ").toLowerCase();
  return {
    slug: n.slug, date: n.date, category: n.category, activity: n.activity, eventStart: n.eventStart, eventEnd: n.eventEnd, location: n.location,
    title: n.title, excerpt: n.excerpt, translationPl: n.translationPl, cover: n.images[0], photoCount: n.images.length, searchText: text,
  };
}
export async function getNewsList(): Promise<NewsSummary[]> {
  assertStatic();
  const NEWS = await loadNews();
  return [...NEWS].sort((a, b) => b.date.localeCompare(a.date)).map(toSummary);
}
export async function getNewsItem(slug: string): Promise<NewsItem | null> {
  assertStatic();
  const NEWS = await loadNews();
  return NEWS.find((n) => n.slug === slug) ?? null;
}
export async function getNewsSlugs(): Promise<string[]> { assertStatic(); return (await loadNews()).map((n) => n.slug); }

export async function getActivities(): Promise<{ upcoming: NewsSummary[]; past: NewsSummary[] }> {
  assertStatic();
  const NEWS = await loadNews();
  const today = new Date().toISOString().slice(0, 10);
  const acts = NEWS.filter((n) => n.activity !== null || n.category === "events");
  const isUpcoming = (n: NewsItem) => (n.eventEnd ?? n.eventStart ?? "0000") >= today && n.eventStart !== null;
  return { upcoming: acts.filter(isUpcoming).sort((a, b) => (a.eventStart ?? "").localeCompare(b.eventStart ?? "")).map(toSummary), past: acts.filter((n) => !isUpcoming(n)).sort(byDateDesc).map(toSummary) };
}
export async function getRelatedNews(topic: TradeSlug): Promise<NewsSummary[]> {
  assertStatic();
  const NEWS = await loadNews();
  return NEWS.filter((n) => n.topics.includes(topic)).sort((a, b) => b.date.localeCompare(a.date)).map(toSummary);
}
export const activityTypeOf = (n: Pick<NewsItem, "activity">): ActivityType => n.activity ?? "other";
