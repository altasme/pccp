import type { Localized, MembershipCategory } from "../types";

// PCCP offers one membership, and it is corporate (confirmed by the client on 2026-12-21; it has no other name).
// Source of the short description and the benefits list: the legacy pccp.ph "Membership" page and its Polish version.
// Fee: PHP 30,000, confirmed by the client on 2026-12-21 (one membership type only). Eligibility rules were not
// supplied (PH-07), so they stay null. A fee renders only when `fee` is set and `feeVisible` is true.
export const MEMBERSHIP_CATEGORIES: MembershipCategory[] = [
  {
    slug: "corporate", name: { en: "Membership", pl: "Członkostwo" },
    description: { en: "For companies and organizations.", pl: "Dla firm i organizacji." },
    eligibility: null, benefits: [], fee: { en: "PHP 30,000", pl: "30 000 PHP" }, feeVisible: true,
  },
];

/** Listed on the legacy Membership page under one heading for all categories. Shown as published, not as a PCCP commitment. */
export const MEMBERSHIP_BENEFITS: Localized[] = [
  { en: "Access to an exclusive business network and direct introductions to potential partners.", pl: "Dostęp do ekskluzywnej sieci biznesowej i bezpośrednie kontakty z potencjalnymi partnerami." },
  { en: "Invitations to events, forums, and trade missions.", pl: "Zaproszenia na wydarzenia, fora i misje handlowe." },
  { en: "Promotion of your company on PCCP platforms and media channels.", pl: "Promocja Twojej firmy na platformach i kanałach medialnych PCCP." },
  { en: "Support in navigating regulatory and investment frameworks in both countries.", pl: "Wsparcie w zakresie poruszania się po ramach regulacyjnych i inwestycyjnych w obu krajach." },
];
