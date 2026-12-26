// What the Website section can edit, organized per page: the text keys (i18n namespaces and key prefixes), the image
// slots (src/content/images.ts) and the data collections (src/content/runtime.ts), with a form schema for each.
import type { DataKey } from "../../../src/content/runtime";
import type { ImageSlot } from "../../../src/content/images";

export type TextSource = { ns: string; prefixes?: string[]; exclude?: string[] };
export type SitePage = {
  id: string; label: string; group: "Pages" | "About" | "Membership" | "Site-wide"; path: string | null; description: string;
  text: TextSource[]; data: DataKey[]; images: ImageSlot[];
};

const ABOUT_OVERVIEW = ["title", "lede", "who", "serve", "how", "explore"];
/** Question texts now live in the form builder's definition; editing them here would change nothing. */
const FORM_BUILDER_KEYS = ["form.fields", "form.hints", "form.type", "form.group", "form.rep", "form.stepLede", "form.steps.membership", "form.steps.details", "form.steps.motivation", "form.steps.review", "form.review.confirm"];
const MEMBERSHIP_PAGE = ["title", "lede", "why", "cat", "benefits", "steps", "cta"];

export const SITE_PAGES: SitePage[] = [
  { id: "home", label: "Home", group: "Pages", path: "", description: "Hero slideshow, introduction, what PCCP opens up, leadership, membership and the latest news.",
    text: [{ ns: "home" }, { ns: "seo", prefixes: ["seo.home"] }], data: ["heroSlides"], images: ["home.intro", "home.does.0", "home.does.1", "home.does.2", "home.does.3", "home.does.4", "home.does.5", "home.membership"] },
  { id: "about", label: "About PCCP", group: "About", path: "about", description: "Who PCCP is, who it serves and how it helps.",
    text: [{ ns: "about", prefixes: ABOUT_OVERVIEW }, { ns: "seo", prefixes: ["seo.about"] }], data: ["overview", "promise"], images: ["about.hero", "about.overview"] },
  { id: "missionVision", label: "Mission and Vision", group: "About", path: "about/mission-vision", description: "The mission statements and, once supplied, the vision.",
    text: [{ ns: "about", prefixes: ["mv"] }, { ns: "seo", prefixes: ["seo.missionVision"] }], data: ["mission", "vision"], images: ["missionVision.hero"] },
  { id: "goals", label: "Goals", group: "About", path: "about/goals", description: "PCCP's published goals.",
    text: [{ ns: "about", prefixes: ["goals"] }, { ns: "seo", prefixes: ["seo.goals"] }], data: ["goals"], images: ["goals.hero"] },
  { id: "history", label: "History", group: "About", path: "about/history", description: "Milestones, each linking to its article.",
    text: [{ ns: "about", prefixes: ["history"] }, { ns: "seo", prefixes: ["seo.history"] }], data: ["history"], images: ["history.hero", "history.side"] },
  { id: "leadership", label: "Leadership", group: "About", path: "about/leadership", description: "Names, positions and portraits of PCCP's leadership.",
    text: [{ ns: "about", prefixes: ["leadership"] }, { ns: "seo", prefixes: ["seo.leadership"] }], data: ["leadership"], images: ["leadership.hero"] },
  { id: "membership", label: "Membership", group: "Membership", path: "membership", description: "Why join, the membership types and fee, benefits and how to join.",
    text: [{ ns: "membership", prefixes: MEMBERSHIP_PAGE }, { ns: "seo", prefixes: ["seo.membership"] }], data: ["membershipCategories", "membershipBenefits"], images: ["membership.hero", "membership.benefits"] },
  { id: "apply", label: "Apply and payment", group: "Membership", path: "membership/apply", description: "The Apply page, the form's buttons and messages, and the payment screen with PCCP's bank details. The questions themselves are edited in Membership, Application form.",
    text: [{ ns: "membership", prefixes: ["apply", "form"], exclude: FORM_BUILDER_KEYS }, { ns: "seo", prefixes: ["seo.apply"] }], data: ["bank"], images: ["apply.hero"] },
  { id: "trade", label: "Trade and Investment", group: "Pages", path: "trade-investment", description: "The overview page and its five topic pages.",
    text: [{ ns: "trade" }, { ns: "seo", prefixes: ["seo.trade"] }], data: [], images: ["trade.hero", "trade.poland-philippines-cooperation", "trade.doing-business-in-the-philippines", "trade.doing-business-in-poland", "trade.investment-opportunities", "trade.networking-partnerships"] },
  { id: "events", label: "Events", group: "Pages", path: "events", description: "Events and activities. The entries themselves are news posts marked as events (see News).",
    text: [{ ns: "events" }, { ns: "seo", prefixes: ["seo.events"] }], data: [], images: ["events.hero"] },
  { id: "news", label: "News page", group: "Pages", path: "news", description: "Labels of the news list and articles. Write and manage posts in News.",
    text: [{ ns: "news" }, { ns: "seo", prefixes: ["seo.news"] }], data: [], images: ["news.hero"] },
  { id: "contact", label: "Contact", group: "Pages", path: "contact", description: "The contact page. Email, address and social links are in Header, footer and contact details.",
    text: [{ ns: "contact" }, { ns: "seo", prefixes: ["seo.contact"] }], data: [], images: ["contact.hero"] },
  { id: "privacy", label: "Privacy Policy", group: "Pages", path: "privacy", description: "The privacy policy, section by section.",
    text: [{ ns: "seo", prefixes: ["seo.privacy"] }], data: ["privacy"], images: [] },
  { id: "global", label: "Header, footer and contact details", group: "Site-wide", path: null, description: "Navigation, buttons, footer, the closing band, contact details, social links and the logo.",
    text: [{ ns: "common" }, { ns: "home", prefixes: ["cta"] }, { ns: "seo", prefixes: ["seo.notFound"] }], data: ["org", "contact"], images: ["global.logo", "global.closing"] },
];

/* ---------- Form schema for data collections ---------- */
export type F =
  | { t: "text"; label: string; hint?: string; nullable?: boolean; multiline?: boolean; mono?: boolean }
  | { t: "loc"; label: string; hint?: string; nullable?: boolean; multiline?: boolean }
  | { t: "locParas"; label: string; hint?: string; nullable?: boolean }
  | { t: "paras"; label: string; hint?: string }
  | { t: "lines"; label: string; hint?: string }
  | { t: "bool"; label: string; hint?: string }
  | { t: "select"; label: string; options: [string, string][]; hint?: string }
  | { t: "date"; label: string; nullable?: boolean }
  | { t: "image"; label: string; nullable?: boolean }
  | { t: "hidden" }
  | { t: "obj"; label?: string; fields: Record<string, F>; nullable?: boolean }
  | { t: "list"; label: string; item: F; title: (v: unknown, i: number) => string; make?: () => unknown; fixed?: boolean; order?: boolean; hint?: string }
  | { t: "byLocale"; label: string; of: F; hint?: string };

const loc = (label: string, o: Partial<{ nullable: boolean; multiline: boolean; hint: string }> = {}): F => ({ t: "loc", label, ...o });
const lt = (v: unknown) => {
  const o = v as { en?: string | null } | null;
  return (o && typeof o === "object" ? o.en : null) ?? "";
};
const short = (s: string, n = 70) => (s.length > n ? `${s.slice(0, n - 1)}...` : s) || "Untitled";
const newId = (p: string) => `${p}${Math.random().toString(36).slice(2, 8)}`;

const SECTION: F = {
  t: "obj", fields: {
    id: { t: "hidden" }, heading: { t: "text", label: "Heading" },
    paragraphs: { t: "paras", label: "Paragraphs" },
    list: { t: "lines", label: "Bullet list (optional)", hint: "One point per line. Leave empty for none." },
  },
};

export const DATA_SCHEMA: Record<DataKey, { label: string; hint?: string; field: F }> = {
  org: { label: "Organization name", field: { t: "obj", fields: { name: { t: "text", label: "Full name" }, shortName: { t: "text", label: "Short name" } } } },
  contact: {
    label: "Contact details", hint: "Shown in the footer, the closing band and on the Contact page. Leave a field empty to hide it.",
    field: {
      t: "obj", fields: {
        email: { t: "text", label: "Email address", nullable: true },
        phone: { t: "text", label: "Phone", nullable: true, hint: "International format, for example +63 2 8123 4567." },
        hours: { t: "text", label: "Office hours", nullable: true },
        address: { t: "obj", label: "Address", nullable: true, fields: { lines: { t: "lines", label: "Address lines", hint: "One line per row." }, mapQuery: { t: "text", label: "Map search text", hint: "What Google Maps should search for." } } },
        socials: {
          t: "list", label: "Social media links", title: (v) => short(String((v as { platform?: string }).platform ?? "")), make: () => ({ platform: "linkedin", url: "" }),
          item: { t: "obj", fields: { platform: { t: "select", label: "Network", options: [["linkedin", "LinkedIn"], ["instagram", "Instagram"], ["facebook", "Facebook"]] }, url: { t: "text", label: "Link", mono: true } } },
        },
      },
    },
  },
  bank: {
    label: "Bank details for the membership fee", hint: "Shown only on the payment screen after an application is sent. Check every digit before publishing.",
    field: { t: "obj", fields: {
      accountName: { t: "text", label: "Account name" }, accountNumber: { t: "text", label: "Account number", mono: true }, bankName: { t: "text", label: "Bank" },
      swift: { t: "text", label: "SWIFT code", mono: true }, branch: { t: "text", label: "Branch" }, branchAddress: { t: "text", label: "Branch address", multiline: true },
    } },
  },
  heroSlides: {
    label: "Hero slideshow", hint: "Shown in this order, 4 seconds each. Photo: wide 16:9 (at least 2560 x 1440). Phone photo: a tall 9:16 version (for example 1080 x 1920) shown on phones instead of cropping the wide one.",
    field: { t: "list", label: "Slides", title: (_v, i) => `Slide ${i + 1}`, make: () => ({ key: "" }),
      item: { t: "obj", fields: { key: { t: "image", label: "Photo" }, mobileKey: { t: "image", label: "Phone photo, tall 9:16 (optional)", nullable: true }, position: { t: "text", label: "Focus point (optional)", hint: "Which part stays in view on narrow screens, for example 50% 30%.", nullable: true } } } },
  },
  overview: { label: "Who we are", field: { t: "locParas", label: "Paragraphs" } },
  promise: { label: "Highlighted statement", field: loc("Statement", { multiline: true }) },
  mission: { label: "Mission", hint: "Each statement is one numbered item.", field: { t: "locParas", label: "Statements", nullable: true } },
  vision: { label: "Vision", hint: "Empty until PCCP supplies an official vision. While empty, the page says it is being prepared.", field: { t: "locParas", label: "Statements", nullable: true } },
  goals: {
    label: "Goals",
    field: { t: "list", label: "Goals", order: true, title: (v) => short(lt((v as { body?: unknown }).body)), make: () => ({ id: newId("g"), order: 0, title: null, status: "approved", body: { en: "", pl: "" } }),
      item: { t: "obj", fields: { id: { t: "hidden" }, order: { t: "hidden" }, title: loc("Title (optional)", { nullable: true }), body: loc("Goal", { multiline: true }),
        status: { t: "select", label: "Polish translation", options: [["approved", "Approved"], ["draft", "Draft"], ["missing", "Missing"]] } } } },
  },
  history: {
    label: "Milestones",
    field: { t: "list", label: "Milestones", order: true, title: (v) => short(lt((v as { title?: unknown }).title)),
      make: () => ({ id: newId("m"), order: 0, date: new Date().toISOString().slice(0, 10), precision: "day", title: { en: "", pl: null }, body: null, href: null }),
      item: { t: "obj", fields: {
        id: { t: "hidden" }, order: { t: "hidden" }, date: { t: "date", label: "Date" }, endDate: { t: "date", label: "End date (for a range)", nullable: true },
        precision: { t: "select", label: "Date shown as", options: [["day", "A day"], ["range", "A date range"], ["reported", "Reported on (publication date)"]] },
        title: loc("Title"), body: loc("Description", { nullable: true, multiline: true }),
        href: { t: "text", label: "Link (optional)", nullable: true, mono: true, hint: "A page on this site without the language, for example news/my-article." },
      } } },
  },
  leadership: {
    label: "Leadership",
    field: { t: "list", label: "People", order: true, title: (v) => short(String((v as { name?: string }).name ?? "")),
      make: () => ({ id: newId("p"), name: "", position: { en: "", pl: "" }, organization: null, bio: null, photo: null, links: [], order: 0 }),
      item: { t: "obj", fields: {
        id: { t: "hidden" }, order: { t: "hidden" }, name: { t: "text", label: "Full name" }, position: loc("Position"),
        organization: loc("Organization (optional)", { nullable: true }), bio: loc("Short biography (optional)", { nullable: true, multiline: true }),
        photo: { t: "image", label: "Portrait", nullable: true },
        links: { t: "list", label: "Links", title: (v) => short(String((v as { label?: string }).label ?? "")), make: () => ({ label: "", url: "" }),
          item: { t: "obj", fields: { label: { t: "text", label: "Label" }, url: { t: "text", label: "Link", mono: true } } } },
      } } },
  },
  membershipCategories: {
    label: "Membership and fee",
    field: { t: "list", label: "Membership", fixed: true, title: (v) => short(lt((v as { name?: unknown }).name)),
      item: { t: "obj", fields: {
        slug: { t: "hidden" }, benefits: { t: "hidden" }, name: loc("Name"), description: loc("Who it is for", { nullable: true }),
        eligibility: loc("Eligibility", { nullable: true, multiline: true }), fee: loc("Fee as shown", { nullable: true, hint: "For example PHP 30,000. The amount charged on the payment screen is set in the code." }),
        feeVisible: { t: "bool", label: "Show the fee on the website" },
      } } },
  },
  membershipBenefits: { label: "Benefits", field: { t: "list", label: "Benefits", title: (v) => short(lt(v)), make: () => ({ en: "", pl: "" }), item: loc("Benefit", { multiline: true }) } },
  privacy: {
    label: "Privacy Policy", hint: "Each language is a list of sections. With no Polish version, Polish visitors see the English one with a notice.",
    field: { t: "byLocale", label: "Policy", of: { t: "list", label: "Sections", title: (v) => short(String((v as { heading?: string }).heading ?? "")), make: () => ({ id: newId("s"), heading: "", paragraphs: [""] }), item: SECTION } },
  },
};
