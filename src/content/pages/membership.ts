import type { Localized, MembershipCategory } from "../types";

// Category names and slugs are fixed. Source of the short descriptions and the benefits list: the legacy pccp.ph
// "Membership" page (English) and its Polish version. Verified by PCCP: no. Eligibility rules and fees were not supplied
// (PH-07), so they stay null: no eligibility, price, or extra benefit is shown. A fee renders only when `fee` is set and
// `feeVisible` is true.
export const MEMBERSHIP_CATEGORIES: MembershipCategory[] = [
  {
    slug: "corporate", name: { en: "Corporate Member", pl: "Członek korporacyjny" },
    description: { en: "For companies and organizations.", pl: "Dla firm i organizacji." },
    eligibility: null, benefits: [], fee: null, feeVisible: false,
  },
  {
    slug: "individual", name: { en: "Individual Member", pl: "Członek indywidualny" },
    description: { en: "For entrepreneurs and professionals.", pl: "Dla przedsiębiorców i profesjonalistów." },
    eligibility: null, benefits: [], fee: null, feeVisible: false,
  },
  {
    slug: "institutional", name: { en: "Institutional Partner", pl: "Partner instytucjonalny" },
    description: { en: "For chambers, associations, and government bodies.", pl: "Dla izb, stowarzyszeń i organów rządowych." },
    eligibility: null, benefits: [], fee: null, feeVisible: false,
  },
];

/** Listed on the legacy Membership page under one heading for all categories. Shown as published, not as a PCCP commitment. */
export const MEMBERSHIP_BENEFITS: Localized[] = [
  { en: "Access to an exclusive business network and direct introductions to potential partners.", pl: "Dostęp do ekskluzywnej sieci biznesowej i bezpośrednie kontakty z potencjalnymi partnerami." },
  { en: "Invitations to events, forums, and trade missions.", pl: "Zaproszenia na wydarzenia, fora i misje handlowe." },
  { en: "Promotion of your company on PCCP platforms and media channels.", pl: "Promocja Twojej firmy na platformach i kanałach medialnych PCCP." },
  { en: "Support in navigating regulatory and investment frameworks in both countries.", pl: "Wsparcie w zakresie poruszania się po ramach regulacyjnych i inwestycyjnych w obu krajach." },
];
