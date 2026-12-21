import { TRADE_PAGES } from "../../content/pages/trade";

export type NavChild = { label: string; to: string };
export type NavItem = { id: string; label: string; to?: string; match: string; children?: NavChild[] };

/** Navigation tree. `label` is an i18n key in the common namespace. History and Leadership are hidden while their data is empty. */
export function buildNav(flags: { hasHistory: boolean; hasLeadership: boolean }): NavItem[] {
  return [
    { id: "home", label: "nav.home", to: "", match: "" },
    {
      id: "about", label: "nav.about", match: "about",
      children: [
        { label: "nav.overview", to: "about" },
        { label: "nav.missionVision", to: "about/mission-vision" },
        { label: "nav.goals", to: "about/goals" },
        ...(flags.hasHistory ? [{ label: "nav.history", to: "about/history" }] : []),
        ...(flags.hasLeadership ? [{ label: "nav.leadership", to: "about/leadership" }] : []),
      ],
    },
    {
      id: "membership", label: "nav.membership", match: "membership",
      children: [
        { label: "nav.whyJoin", to: "membership" },
        { label: "nav.corporate", to: "membership#corporate" },
        { label: "nav.individual", to: "membership#individual" },
        { label: "nav.institutional", to: "membership#institutional" },
        { label: "nav.apply", to: "membership/apply" },
      ],
    },
    {
      id: "trade", label: "nav.trade", match: "trade-investment",
      children: TRADE_PAGES.map((p) => ({ label: `trade.${p.slug}`, to: `trade-investment/${p.slug}` })),
    },
    { id: "events", label: "nav.events", to: "events", match: "events" },
    { id: "news", label: "nav.news", to: "news", match: "news" },
    { id: "contact", label: "nav.contact", to: "contact", match: "contact" },
  ];
}
