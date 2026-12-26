// Single entry point for site facts, CTA seams and feature switches. Components never import the modules under
// ./pages directly: they read through getContent.ts (the Phase 2 seam) and useTranslation.
import type { Locale } from "./types";
import { MEMBERSHIP_FEE_CENTAVOS } from "../lib/membership-form";

export const ORG = {
  name: "Polish Chamber of Commerce in the Philippines",
  shortName: "PCCP",
  // Official logo supplied on the legacy site (G1). The file is only resized, never redrawn.
  logo: { src: "brand/logo", w: 997, h: 279 },
} as const;

// Source: legacy pccp.ph contact block (footer, legal notice). The phone number on the legacy legal notice
// (+1 646 ...) looks like website-builder sample text and is NOT used until PCCP confirms it (PH-09).
export const CONTACT = {
  email: "info@pccp.ph" as string | null,
  phone: null as string | null,
  address: { lines: ["Bldg. 1, One Fort Santiago", "Sta. Clara Street, Intramuros", "Manila 1002"], mapQuery: "One Fort Santiago, Sta. Clara Street, Intramuros, Manila 1002" } as { lines: string[]; mapQuery: string } | null,
  hours: null as string | null,
  // Only links published on the legacy site's home page. Facebook is absent because none was supplied.
  socials: [
    { platform: "linkedin" as "linkedin" | "instagram" | "facebook", url: "https://www.linkedin.com/company/polish-chamber-of-commerce-in-the-philippines-pccp/" },
    { platform: "instagram" as "linkedin" | "instagram" | "facebook", url: "https://www.instagram.com/pccp_official/" },
  ],
};

// The conversion seam (spec section 8). Phase 2 flips `mode` to "form" and FORMS_MODE to "api".
export const CTA = {
  membershipApply: { mode: "mailto" as "mailto" | "form", subject: { en: "Membership application", pl: "Wniosek o członkostwo" } },
  contact: { mode: "mailto" as "mailto" | "form", subject: { en: "Enquiry from the PCCP website", pl: "Zapytanie ze strony PCCP" } },
  // PCCP's earlier Google Form (https://forms.gle/VEvtbLmbcuWfMwhQ8) is replaced by the website's own application
  // form (src/components/forms/MembershipForm.tsx). Set a URL here only to link an external form again.
  externalApplicationForm: null as string | null,
};
export const CONTENT_SOURCE = "static" as "static" | "api";
export const FORMS_MODE = "mailto" as "mailto" | "api";
export const COMMERCE_MODE = "none" as const;

export const SEO = {
  siteUrl: (import.meta.env.VITE_SITE_URL as string | undefined) ?? "https://pccp.ph",
  preview: import.meta.env.VITE_PCCP_PREVIEW === "1",
  ogImage: "og",
};

// Cloudflare Web Analytics (cookieless). The beacon renders only when PCCP's token is set. No token is stored here yet.
export const ANALYTICS = { cloudflareBeaconToken: null as string | null };

export const DEFAULT_LOCALE: Locale = "en";


/**
 * Home hero slideshow, supplied by the client on 2026-12-21 (assets-src/hero). Order is set here; each slide shows for 4 s.
 * Built-in keys "hero/slide-N" are public/assets/hero/slide-N-{900,1672}.webp (from assets-src/hero/slide-N.webp). The admin
 * can replace the list with uploaded images ("media/<id>").
 */
export const HERO_SLIDES: { key: string; position?: string; mobileKey?: string | null }[] = [1, 3, 4, 7, 2].map((n) => ({ key: `hero/slide-${n}`, mobileKey: `hero/slide-${n}` }));

/** Membership fee payment by bank transfer. Bank details as published on PCCP's own membership Google Form (supplied
 *  by the client, 2026-12-21). They are shown only on the payment screen after an application is submitted. */
export const PAYMENT = {
  method: "bank_transfer" as const, // bank transfer only, by client decision (2026-12-21); no online card or GCash payment
  feeCentavos: MEMBERSHIP_FEE_CENTAVOS, // one fee for every type; the API stores the same constant with each application
  currency: "PHP",
  bank: {
    accountName: "Polish Chamber of Commerce in the Philippines Inc.",
    accountNumber: "012948002494",
    bankName: "BDO",
    swift: "BNORPHMM",
    branch: "BGC - One Park Drive",
    branchAddress: "G/F One Park Drive, 9th Ave. Cor. 11th Drive, Brgy. Fort Bonifacio, Bonifacio Global City, Taguig City",
  },
};
