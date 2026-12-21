import { CONTACT, CTA } from "../content/site";
import type { Locale } from "../content/types";

/** mailto link with a prefilled subject (and optional body). Returns null when no email is configured (PH-09). */
export function mailto(subject: string, body?: string): string | null {
  if (!CONTACT.email) return null;
  const q = [`subject=${encodeURIComponent(subject)}`];
  if (body) q.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${CONTACT.email}?${q.join("&")}`;
}

export const applySubject = (locale: Locale, category?: string) => `${CTA.membershipApply.subject[locale]}${category ? `: ${category}` : ""}`;
export const contactSubject = (locale: Locale) => CTA.contact.subject[locale];
