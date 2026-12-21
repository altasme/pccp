import type { Goal, Localized } from "../types";

// Source for everything in this file: legacy pccp.ph home page (English) and its Polish version (/pl/).
// Verified by PCCP: no. English is shown as published; Polish is the live site's own translation.
export const OVERVIEW: Localized<string[]> = {
  en: [
    "The Polish Chamber of Commerce in the Philippines (PCCP) is a platform connecting Polish and Filipino entrepreneurs, investors, and institutions.",
    "It was established to strengthen bilateral relations and business exchange between Poland and the Philippines. PCCP supports companies through networking, trade facilitation, promotion of Polish products, and cooperation with local partners.",
    "Together with an advisory board and founding members, PCCP builds bridges between the two countries' business communities.",
  ],
  pl: [
    "Polska Izba Handlowa na Filipinach (PCCP) jest platformą łączącą polskich i filipińskich przedsiębiorców, inwestorów oraz instytucje.",
    "Została utworzona w celu wzmocnienia stosunków dwustronnych i wymiany handlowej między Polską a Filipinami. Wspieramy firmy poprzez networking, ułatwianie handlu, promocję polskich produktów oraz współpracę z lokalnymi partnerami.",
    "Wraz z radą doradczą i członkami założycielami, PCCP buduje mosty między społecznościami biznesowymi obu krajów.",
  ],
};
export const OVERVIEW_STATUS = { pl: "approved" } as const;

export const PROMISE: Localized<string> = {
  en: "We promote Polish business expertise, innovation, and products in the Philippine market while supporting Filipino investors looking toward Poland and the European Union.",
  pl: "Promujemy polską wiedzę biznesową, innowacje i produkty na rynku filipińskim, jednocześnie wspierając filipińskich inwestorów zainteresowanych Polską i Unią Europejską.",
};

export const MISSION: Localized<string[]> | null = {
  en: [
    "To strengthen economic, cultural, and social cooperation between Poland and the Philippines.",
    "To create a trusted and collaborative environment for businesses that believe in shared growth and responsible partnership.",
  ],
  pl: [
    "Wzmacnianie współpracy gospodarczej, kulturalnej i społecznej między Polską a Filipinami.",
    "Tworzenie środowiska opartego na zaufaniu i współpracy dla firm, które wierzą we wspólny rozwój i odpowiedzialne partnerstwo.",
  ],
};
/** No official vision statement has been supplied (PH-03). */
export const VISION: Localized<string[]> | null = null;

export const GOALS: Goal[] = [
  {
    id: "g1", order: 1, title: null, status: "approved",
    body: {
      en: "Support Polish businesses entering the Philippine market and Filipino companies seeking partnerships in Poland.",
      pl: "Wspieraj polskie firmy wchodzące na rynek filipiński oraz filipińskie przedsiębiorstwa poszukujące partnerów w Polsce.",
    },
  },
  {
    id: "g2", order: 2, title: null, status: "approved",
    body: {
      en: "Facilitate networking, B2B meetings, trade fairs, and investment missions.",
      pl: "Ułatwianie nawiązywania kontaktów, spotkań B2B, targów i misji inwestycyjnych.",
    },
  },
  {
    id: "g3", order: 3, title: null, status: "approved",
    body: {
      en: "Collaborate with public institutions, including the Polish Embassy, the Polish Investment and Trade Agency (PAIH), and local chambers.",
      pl: "Współpracuj z instytucjami publicznymi, w tym z Ambasadą RP, Polską Agencją Inwestycji i Handlu (PAIH) oraz lokalnymi izbami gospodarczymi.",
    },
  },
  {
    id: "g4", order: 4, title: null, status: "approved",
    body: {
      en: "Strengthen the visibility of Polish products, services, and technologies in Southeast Asia.",
      pl: "Wzmocnienie widoczności polskich produktów, usług i technologii w Azji Południowo-Wschodniej.",
    },
  },
];
