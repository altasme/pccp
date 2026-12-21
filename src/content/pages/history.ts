import type { Milestone } from "../types";

// Not an institutional history: PCCP has not supplied one (checklist item C4). These are dated events that PCCP itself
// reported in its published news, each linking to the article. Precision "reported" means the article gives no date for the event, so the publication date is shown. No founding date is stated because none was supplied.
export const HISTORY: Milestone[] = [
  {
    id: "m1", order: 1, date: "2025-11-25", precision: "day",
    title: { en: "Launch of the Polish Chamber of Commerce in the Philippines", pl: null },
    body: { en: "The newly established chamber, together with ZBH Manila and with the support of the Polish Embassy in Manila, hosted its launch event at Ascott BGC.", pl: null },
    href: "news/celebrating-the-launch-of-the-polish-chamber-of-commerce-in-the-philippines-pccp",
  },
  {
    id: "m2", order: 2, date: "2026-10-05", endDate: "2026-10-08", precision: "range",
    title: { en: "State visit of the President of Poland", pl: null },
    body: { en: "PCCP took part in the Polish-Philippine IT Business Summit and a presidential reception during the first visit to the Philippines by a sitting Polish head of state.", pl: null },
    href: "news/president-nawrockis-historic-visit-to-the-philippines-a-proud-moment-for-pccp",
  },
  {
    id: "m3", order: 3, date: "2026-10-13", precision: "day",
    title: { en: "Polish business delegation in Malolos, Bulacan", pl: null },
    body: { en: "A delegation of PAIH, PCCP, and Europe Asia Link Corporation met local government officials, business leaders, and professional and academic organizations.", pl: null },
    href: "news/strengthening-polish-philippine-business-ties-pccp-delegation-visits-malolos-bulacan",
  },
  {
    id: "m4", order: 4, date: "2026-11-15", precision: "reported",
    title: { en: "Polish business delegation in Batangas City", pl: null },
    body: { en: "PCCP was involved in organizing a visit to explore long-term partnerships between Polish businesses and the local government.", pl: null },
    href: "news/pccp-facilitated-polish-delegation-visits-batangas-city-to-explore-business-and-investment-opportunities",
  },
  {
    id: "m5", order: 5, date: "2026-11-23", precision: "reported",
    title: { en: "Meeting with Polish parliamentary representatives", pl: null },
    body: { en: "PCCP representatives discussed Polish companies in the Philippine market and bilateral trade with a Member of the Polish Parliament.", pl: null },
    href: "news/pccp-meets-with-polish-parliamentary-representatives",
  },
];
