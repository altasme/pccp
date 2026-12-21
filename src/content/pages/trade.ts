import type { TradeSlug } from "../types";

export const TRADE_PAGES: { slug: TradeSlug; icon: "handshake" | "ship" | "landmark" | "trending" | "network" }[] = [
  { slug: "poland-philippines-cooperation", icon: "handshake" },
  { slug: "doing-business-in-the-philippines", icon: "ship" },
  { slug: "doing-business-in-poland", icon: "landmark" },
  { slug: "investment-opportunities", icon: "trending" },
  { slug: "networking-partnerships", icon: "network" },
];
// The page bodies are placeholders (PH-08) until PCCP supplies verified content (C7). Any figure or official reference
// added later needs a source URL and a verified-by name in its content record before it may render.
