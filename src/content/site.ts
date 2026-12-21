// Single entry point for site facts, CTA seams and feature switches. Components never import the modules under
// ./pages directly: they read through getContent.ts (the Phase 2 seam) and useTranslation.
import type { Locale } from "./types";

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
    { platform: "linkedin" as const, url: "https://www.linkedin.com/company/polish-chamber-of-commerce-in-the-philippines-pccp/" },
    { platform: "instagram" as const, url: "https://www.instagram.com/pccp_official/" },
  ],
};

// The conversion seam (spec section 8). Phase 2 flips `mode` to "form" and FORMS_MODE to "api".
export const CTA = {
  membershipApply: { mode: "mailto" as "mailto" | "form", subject: { en: "Membership application", pl: "Wniosek o członkostwo" } },
  contact: { mode: "mailto" as "mailto" | "form", subject: { en: "Enquiry from the PCCP website", pl: "Zapytanie ze strony PCCP" } },
  // The legacy site's "Register" button opened this Google Form, owned by PCCP. Shown as a second option on the
  // apply page only. PCCP must confirm it is still live and is the form they want to keep using.
  externalApplicationForm: "https://forms.gle/VEvtbLmbcuWfMwhQ8" as string | null,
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
 * Hero background video, supplied by PCCP (zip delivered 2026-12-21: flags, Warsaw, Manila, a handshake).
 * Re-encoded without audio: 1920x1080 for desktop (about 5 MB) and 1280x720 for narrow screens (about 2.6 MB).
 * Licence for the footage should be confirmed by PCCP (HANDOVER section 9). Set to null to show the poster only.
 * To replace: 16:9, no audio, 20 to 40 seconds, loopable, H.264 MP4; keep the file names or edit HERO_VIDEO.
 */
export const HERO_VIDEO: { src: string; srcSmall: string; type: string; poster: string; width: number; height: number } | null = {
  src: "/assets/video/hero-1080.mp4", srcSmall: "/assets/video/hero-720.mp4", type: "video/mp4",
  poster: "/assets/video/hero-poster-1280.webp", width: 1280, height: 720,
};
