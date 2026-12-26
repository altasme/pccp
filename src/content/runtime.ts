// Published content from the admin panel, applied over the defaults in this folder and in src/i18n.
//
// The site is prerendered from the defaults at build time. Once PCCP publishes from /admin, the Worker renders every
// page on the edge with the published content (worker/site.ts), and the browser applies the same content before it
// hydrates (src/content/boot.ts). Both call applyContent(), so server and browser always render the same thing.
//
// What can be overridden:
//   i18n   any text key of any namespace, per locale (flat dot keys, as the admin lists them)
//   data   whole collections (leadership, history, goals, contact details, privacy policy, ...)
//   images any image slot on any page (src/content/images.ts) and the hero slides
//   media  the manifest of images uploaded in the admin (served from R2 at /media/)
//   news   posts written in the admin, edits of built-in articles, and hidden articles
//   form   the membership application form published from the admin's form builder
import { resetI18n, resources } from "../i18n";
import { defaultForm, type FormDefinition } from "../lib/form-schema";
import { GOALS, MISSION, OVERVIEW, PROMISE, VISION } from "./pages/about";
import { HISTORY } from "./pages/history";
import { LEADERSHIP } from "./pages/leadership";
import { MEMBERSHIP_BENEFITS, MEMBERSHIP_CATEGORIES } from "./pages/membership";
import { PRIVACY } from "./pages/privacy";
import { CONTACT, HERO_SLIDES, ORG, PAYMENT } from "./site";
import type { Locale, NewsItem } from "./types";

export type MediaEntry = { widths: number[]; ratio: number; w: number; h: number };

export type SiteContent = {
  /** Content version: increases on every publish. 0 means the built-in defaults. */
  v: number;
  i18n?: Partial<Record<Locale, Record<string, Record<string, string>>>>;
  data?: Partial<DataValues>;
  images?: Record<string, string>;
  media?: Record<string, MediaEntry>;
  /** The live membership form: its revision (0 = built-in) and definition. */
  form?: { revision: number; definition: FormDefinition };
};

/** News changes from the admin: full posts (new, or edits that replace a built-in article by slug) and hidden slugs. */
export type NewsOverlay = { posts: NewsItem[]; hidden: string[] };

const clone = <T,>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));

/** Every editable collection and its built-in value. The admin's schema (src/content/schema.ts) describes each one. */
const DEFAULT_DATA = {
  org: { name: ORG.name, shortName: ORG.shortName },
  contact: { email: CONTACT.email, phone: CONTACT.phone, address: CONTACT.address, hours: CONTACT.hours, socials: CONTACT.socials },
  bank: PAYMENT.bank,
  heroSlides: HERO_SLIDES,
  overview: OVERVIEW,
  promise: PROMISE,
  mission: MISSION,
  vision: VISION,
  goals: GOALS,
  history: HISTORY,
  leadership: LEADERSHIP,
  membershipCategories: MEMBERSHIP_CATEGORIES,
  membershipBenefits: MEMBERSHIP_BENEFITS,
  privacy: PRIVACY,
};
export type DataValues = typeof DEFAULT_DATA;
export type DataKey = keyof DataValues;

const PRISTINE = clone(DEFAULT_DATA);
const PRISTINE_I18N = clone(resources);

let current: SiteContent = { v: 0 };
let newsOverlay: NewsOverlay = { posts: [], hidden: [] };

/** A deep copy of the built-in value of one collection (for the admin's "reset to default"). */
export function defaultData<K extends DataKey>(key: K): DataValues[K] { return clone(PRISTINE[key]); }
export function defaultI18n() { return PRISTINE_I18N; }

/** The value pages render: the published override when there is one, else the built-in value. */
export function data<K extends DataKey>(key: K): DataValues[K] {
  const o = current.data?.[key];
  return (o === undefined ? PRISTINE[key] : o) as DataValues[K];
}
export const contentVersion = () => current.v;
export const imageOverride = (slot: string): string | undefined => current.images?.[slot];
export const mediaEntry = (key: string): MediaEntry | undefined => current.media?.[key];
export const currentNews = () => newsOverlay;

const BUILT_IN_FORM = defaultForm();
let formPreview: FormDefinition | null = null;
/** The membership form pages render: a builder preview, else the published form, else the built-in one. */
export function currentForm(): { revision: number; definition: FormDefinition; preview: boolean } {
  if (formPreview) return { revision: current.form?.revision ?? 0, definition: formPreview, preview: true };
  return current.form ? { ...current.form, preview: false } : { revision: 0, definition: BUILT_IN_FORM, preview: false };
}
/** Used only by the form builder's preview frame (src/components/forms/MembershipForm.tsx). */
export function setFormPreview(d: FormDefinition | null) { formPreview = d; }

function setPath(target: Record<string, unknown>, path: string, value: string) {
  const parts = path.split(".");
  let o = target;
  for (let i = 0; i < parts.length - 1; i++) {
    const next = o[parts[i]];
    if (typeof next !== "object" || next === null) o[parts[i]] = {};
    o = o[parts[i]] as Record<string, unknown>;
  }
  o[parts[parts.length - 1]] = value;
}

/** Objects that components import directly from site.ts are patched in place, so no component has to change. */
function patchSiteObjects() {
  const org = data("org");
  Object.assign(ORG as unknown as Record<string, unknown>, { name: org.name, shortName: org.shortName });
  Object.assign(CONTACT, clone(data("contact")));
  Object.assign(PAYMENT.bank, clone(data("bank")));
  HERO_SLIDES.splice(0, HERO_SLIDES.length, ...clone(data("heroSlides")));
}

/**
 * Applies published content (or, with { v: 0 }, restores the defaults). Safe to call repeatedly: it always starts from
 * the pristine defaults, so content that was removed in the admin disappears again.
 */
export function applyContent(content: SiteContent | null | undefined, news?: NewsOverlay | null) {
  current = content && typeof content === "object" ? content : { v: 0 };
  newsOverlay = news ?? { posts: [], hidden: [] };
  for (const loc of Object.keys(resources) as Locale[]) {
    const fresh = clone(PRISTINE_I18N[loc]);
    for (const [ns, keys] of Object.entries(current.i18n?.[loc] ?? {})) {
      if (!fresh[ns]) continue;
      for (const [k, v] of Object.entries(keys)) if (typeof v === "string") setPath(fresh[ns] as Record<string, unknown>, k, v);
    }
    for (const ns of Object.keys(resources[loc])) delete resources[loc][ns];
    Object.assign(resources[loc], fresh);
  }
  resetI18n();
  patchSiteObjects();
}

/** Built-in news merged with the admin's posts: a post with a built-in slug replaces it, hidden slugs disappear. */
export function mergeNews(builtIn: NewsItem[]): NewsItem[] {
  const { posts, hidden } = newsOverlay;
  const bySlug = new Map(builtIn.map((n) => [n.slug, n] as const));
  for (const p of posts) bySlug.set(p.slug, p);
  const gone = new Set(hidden);
  return [...bySlug.values()].filter((n) => !gone.has(n.slug));
}
