import type { TradeSlug } from "../types";

export const TRADE_PAGES: { slug: TradeSlug; icon: "handshake" | "ship" | "landmark" | "trending" | "network" }[] = [
  { slug: "poland-philippines-cooperation", icon: "handshake" },
  { slug: "doing-business-in-the-philippines", icon: "ship" },
  { slug: "doing-business-in-poland", icon: "landmark" },
  { slug: "investment-opportunities", icon: "trending" },
  { slug: "networking-partnerships", icon: "network" },
];
// Page copy lives in the trade i18n namespace (page.<slug>.*). It is a draft for PCCP approval, built only from PCCP's published goals, membership benefits, partners and news (no figures). Any figure or official reference
// added later needs a source URL and a verified-by name in its content record before it may render.
