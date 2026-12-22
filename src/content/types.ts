export type Locale = "en" | "pl";
export const LOCALES: Locale[] = ["en", "pl"];
export type Localized<T = string> = { en: T | null; pl: T | null };
/** Only "approved" Polish is shown publicly. "draft" and "missing" show English plus a notice (PH-13). */
export type TranslationStatus = "missing" | "draft" | "approved";

export type TradeSlug =
  | "poland-philippines-cooperation"
  | "doing-business-in-the-philippines"
  | "doing-business-in-poland"
  | "investment-opportunities"
  | "networking-partnerships";

export type NewsCategory = "news" | "announcements" | "business" | "trade_investment" | "events" | "delegations" | "institutional";
export type ActivityType = "delegation" | "conference" | "networking" | "business_forum" | "other";

export type Block = { type: "p"; text: string } | { type: "ul"; items: string[] };

export type NewsItem = {
  slug: string;
  /** Publication date, ISO yyyy-mm-dd. */
  date: string;
  category: NewsCategory;
  /** Set when the item is also an event or activity of the chamber. */
  activity: ActivityType | null;
  /** Date of the event itself, only when the source states it. */
  eventStart: string | null;
  eventEnd: string | null;
  location: string | null;
  title: Localized;
  excerpt: Localized;
  body: Localized<Block[]>;
  translationPl: TranslationStatus;
  topics: TradeSlug[];
  images: { key: string; alt: Localized }[];
  sourceUrl: string;
  /** Set on posts written in the admin panel. Their share image is the cover photo (built-in articles have a generated one). */
  origin?: "admin";
};

export type Leader = {
  id: string;
  name: string;
  position: Localized;
  organization: Localized | null;
  bio: Localized | null;
  photo: string | null;
  links: { label: string; url: string }[];
  order: number;
};

export type MembershipCategory = {
  slug: "corporate";
  name: Localized;
  description: Localized | null;
  eligibility: Localized | null;
  benefits: Localized[];
  fee: Localized | null;
  feeVisible: boolean;
};

export type Goal = { id: string; title: Localized | null; body: Localized; order: number; status: TranslationStatus };
export type Milestone = { id: string; date: string; precision: "day" | "range" | "reported"; endDate?: string; title: Localized; body: Localized | null; href: string | null; order: number };

/** What list pages and cards need. The full body stays out of list payloads. */
export type NewsSummary = Pick<NewsItem, "slug" | "date" | "category" | "activity" | "eventStart" | "eventEnd" | "location" | "title" | "excerpt" | "translationPl"> & {
  cover: { key: string; alt: Localized };
  photoCount: number;
  searchText: string;
};
