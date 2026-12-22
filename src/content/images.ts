// Every photograph a page shows outside its data (news covers and leadership portraits live with their records).
// The admin's Website section lists these per page; PCCP can swap any of them for a built-in or uploaded image.
// Pages read a slot with slotImage() from src/lib/image.ts, never a hardcoded key.
const N = "news/pccp-facilitated-polish-delegation-visits-batangas-city-to-explore-business-and-investment-opportunities";
const LAUNCH = "news/celebrating-the-launch-of-the-polish-chamber-of-commerce-in-the-philippines-pccp";
const VISIT = "news/president-nawrockis-historic-visit-to-the-philippines-a-proud-moment-for-pccp";

export const IMAGE_SLOTS = {
  "global.logo": { page: "global", label: "Logo (leave on the official file unless PCCP supplies a new one)", default: "" },
  "global.closing": { page: "global", label: "Closing band photo, shown at the end of most pages", default: "gallery/community-gathering" },
  "home.intro": { page: "home", label: "Introduction photo", default: "news/launch-hero" },
  "home.does.0": { page: "home", label: "What PCCP opens up: row 1", default: "gallery/launch-networking" },
  "home.does.1": { page: "home", label: "What PCCP opens up: row 2", default: "gallery/poland-pavilion" },
  "home.does.2": { page: "home", label: "What PCCP opens up: row 3", default: "gallery/launch-address" },
  "home.does.3": { page: "home", label: "What PCCP opens up: row 4", default: `${N}/04` },
  "home.does.4": { page: "home", label: "What PCCP opens up: row 5", default: "gallery/it-business-summit-2026" },
  "home.does.5": { page: "home", label: "What PCCP opens up: row 6", default: "gallery/launch-guests" },
  "home.membership": { page: "home", label: "Membership panel photo", default: `${LAUNCH}/03` },
  "about.hero": { page: "about", label: "Page header", default: "gallery/launch-reception" },
  "about.overview": { page: "about", label: "Overview photo", default: "gallery/launch-guests" },
  "missionVision.hero": { page: "missionVision", label: "Page header (also its link tile on About)", default: "gallery/launch-welcome-address" },
  "goals.hero": { page: "goals", label: "Page header (also its link tile on About)", default: "gallery/pavilion-opening" },
  "history.hero": { page: "history", label: "Page header (also its link tile on About)", default: "gallery/launch-venue" },
  "history.side": { page: "history", label: "Photo beside the timeline", default: `${VISIT}/03` },
  "leadership.hero": { page: "leadership", label: "Page header (also its link tile on About)", default: "gallery/launch-address" },
  "membership.hero": { page: "membership", label: "Page header", default: "gallery/launch-networking" },
  "membership.benefits": { page: "membership", label: "Benefits photo", default: `${LAUNCH}/03` },
  "apply.hero": { page: "apply", label: "Page header", default: "gallery/launch-conversation" },
  "trade.hero": { page: "trade", label: "Trade and Investment page header", default: "gallery/poland-pavilion" },
  "trade.poland-philippines-cooperation": { page: "trade", label: "Poland-Philippines Cooperation header", default: "gallery/launch-address" },
  "trade.doing-business-in-the-philippines": { page: "trade", label: "Doing Business in the Philippines header", default: `${N}/05` },
  "trade.doing-business-in-poland": { page: "trade", label: "Doing Business in Poland header", default: "gallery/pavilion-opening" },
  "trade.investment-opportunities": { page: "trade", label: "Investment Opportunities header", default: `${N}/01` },
  "trade.networking-partnerships": { page: "trade", label: "Networking and Partnerships header", default: "gallery/launch-toast" },
  "events.hero": { page: "events", label: "Page header", default: "gallery/it-business-summit-2026" },
  "news.hero": { page: "news", label: "Page header", default: `${VISIT}/03` },
  "contact.hero": { page: "contact", label: "Page header", default: "gallery/launch-toast" },
} as const satisfies Record<string, { page: string; label: string; default: string }>;

export type ImageSlot = keyof typeof IMAGE_SLOTS;
