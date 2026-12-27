// Membership application: the fee, the payment report and the API paths, shared by the form in the browser and the
// Worker API (worker/api.ts). The questions themselves are a form definition that PCCP edits in the admin's form
// builder (src/lib/form-schema.ts); the original questions follow PCCP's own Google Form (2026), supplied by the client.

import { DEFAULT_FEE_CENTAVOS } from "./form-schema";

// The original fee. The fee in force is part of the published form (feeOf in form-schema.ts), edited in the admin.
export const MEMBERSHIP_FEE_CENTAVOS = DEFAULT_FEE_CENTAVOS;

export type ErrorCode = "required" | "date" | "tooLong";
type Rule = { max: number; optional?: boolean; kind?: "date" };
const DATE = /^\d{4}-\d{2}-\d{2}$/;
function checkText(v: string, rule: Rule, optional: boolean): ErrorCode | undefined {
  if (!v) return optional ? undefined : "required";
  if (v.length > rule.max) return "tooLong";
  if (rule.kind === "date" && !DATE.test(v)) return "date";
  return undefined;
}

/** The applicant's own report of a bank transfer, sent from the payment screen after submission. */
export const PAYMENT_FIELDS = {
  paidOn: { max: 10, kind: "date" },
  bankReference: { max: 100 },
  payerName: { max: 200, optional: true },
} as const satisfies Record<string, Rule>;
export type PaymentField = keyof typeof PAYMENT_FIELDS;
export type PaymentReport = Record<PaymentField, string>;
export type PaymentErrors = Partial<Record<PaymentField, ErrorCode>>;

export function normalizePayment(raw: Record<string, unknown>): PaymentReport {
  const out = {} as PaymentReport;
  for (const k of Object.keys(PAYMENT_FIELDS) as PaymentField[]) out[k] = typeof raw[k] === "string" ? (raw[k] as string).trim() : "";
  return out;
}
export function validatePayment(p: PaymentReport, today = new Date()): PaymentErrors {
  const errors: PaymentErrors = {};
  for (const k of Object.keys(PAYMENT_FIELDS) as PaymentField[]) {
    const rule: Rule = PAYMENT_FIELDS[k];
    const e = checkText(p[k], rule, !!rule.optional);
    if (e) errors[k] = e;
  }
  if (!errors.paidOn) {
    const d = new Date(p.paidOn + "T00:00:00Z");
    const tomorrow = new Date(today.getTime() + 86_400_000);
    if (Number.isNaN(d.getTime()) || d > tomorrow || d < new Date("2025-01-01T00:00:00Z")) errors.paidOn = "date";
  }
  return errors;
}

/** Short reference shown to the applicant and used on the bank transfer. Derived from the application id. */
export const shortRef = (id: string) => "PCCP-" + id.replace(/-/g, "").slice(0, 8).toUpperCase();

/** Hidden field that people never fill; bots often do. */
export const HONEYPOT = "faxNumber";
/** Submissions sent sooner than this after the form opened are treated as automated. */
export const MIN_FILL_MS = 4000;
export const API_PATH = "/api/membership-applications";
export const PAYMENT_API_PATH = "/api/membership-applications/payment";
/** Reopens a saved application from the applicant's personal payment link (id and token, never in a query string). */
export const STATUS_API_PATH = "/api/membership-applications/status";
/** The personal payment link: the id and token travel in the fragment, so they never reach a server log or Referer. */
export const payLink = (origin: string, locale: string, id: string, token: string) => `${origin}/${locale}/membership/apply/#pay=${id}.${token}`;
export function parsePayFragment(hash: string): { id: string; token: string } | null {
  const m = /^#pay=([0-9a-f-]{36})\.([A-Za-z0-9_-]{20,64})$/.exec(hash);
  return m ? { id: m[1], token: m[2] } : null;
}
