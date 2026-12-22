// Membership application: one field list and one validator, shared by the form in the browser and the Worker API
// (worker/api.ts), so the two can never disagree. Questions follow PCCP's own Google Form (2026), supplied by the client.

// Three membership types at one fee, PHP 30,000 (confirmed by the client on 2026-12-21).
export const MEMBERSHIP_TYPES = ["corporate", "individual", "institutional"] as const;
export type MembershipType = (typeof MEMBERSHIP_TYPES)[number];
export const MEMBERSHIP_FEE_CENTAVOS = 3_000_000;

type Rule = { max: number; optional?: boolean; kind?: "email" | "phone" | "url" | "date"; long?: boolean };

/** Text fields, in form order. `max` is a character limit; `optional` fields may be empty. */
export const TEXT_FIELDS = {
  fullName: { max: 200 },
  email: { max: 254, kind: "email" },
  phone: { max: 40, kind: "phone" },
  organization: { max: 200 },
  position: { max: 200, optional: true },
  registrationNumber: { max: 100 },
  tin: { max: 50 },
  industry: { max: 200 },
  address: { max: 500 },
  website: { max: 300, optional: true, kind: "url" },
  repName: { max: 200, optional: true },
  repPosition: { max: 200, optional: true },
  repEmail: { max: 254, optional: true, kind: "email" },
  repPhone: { max: 40, optional: true, kind: "phone" },
  connection: { max: 3000, long: true },
  expectations: { max: 3000, long: true },
  contribution: { max: 3000, long: true },
} as const satisfies Record<string, Rule>;

export type TextField = keyof typeof TEXT_FIELDS;
export const CHECKS = ["feesCommitment", "declaration", "privacyConsent"] as const;
export type CheckField = (typeof CHECKS)[number];
export type FieldName = "membershipType" | TextField | CheckField;

/** Fields that are optional, or do not apply, for a given membership type. */
const OPTIONAL_FOR: Record<MembershipType, TextField[]> = {
  corporate: [],
  individual: ["organization", "registrationNumber"],
  institutional: ["registrationNumber", "tin"],
};
const NOT_APPLICABLE: Record<MembershipType, TextField[]> = {
  corporate: [],
  individual: ["repName", "repPosition", "repEmail", "repPhone"],
  institutional: [],
};

export function isOptional(f: TextField, type?: string) {
  const rule: Rule = TEXT_FIELDS[f];
  return !!rule.optional || (isType(type) && OPTIONAL_FOR[type].includes(f));
}
export function applies(f: TextField, type?: string) {
  return !(isType(type) && NOT_APPLICABLE[type].includes(f));
}
export function isType(v: unknown): v is MembershipType {
  return (MEMBERSHIP_TYPES as readonly unknown[]).includes(v);
}

export const STEP_KEYS = ["membership", "details", "motivation", "review"] as const;
/** The four steps before submission. Validation runs per step in the browser and on everything in the Worker. */
export const STEPS: FieldName[][] = [
  ["membershipType"],
  ["fullName", "email", "phone", "organization", "position", "registrationNumber", "tin", "industry", "address", "website", "repName", "repPosition", "repEmail", "repPhone"],
  ["connection", "expectations", "contribution"],
  ["feesCommitment", "declaration", "privacyConsent"],
];

export type Application = { membershipType: MembershipType } & Record<TextField, string> & Record<CheckField, boolean>;
export type ErrorCode = "required" | "email" | "phone" | "url" | "date" | "tooLong" | "invalid";
export type Errors = Partial<Record<FieldName, ErrorCode>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9 ()./-]{6,40}$/;
const URLISH = /^(https?:\/\/)?[^\s/.]+\.[^\s]{2,}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const truthy = (v: unknown) => v === true || v === "on" || v === "true" || v === "1";

/** Turns raw input (JSON body or form fields) into a trimmed application. Unknown keys are dropped, and fields that
 *  do not apply to the chosen type are emptied. */
export function normalize(raw: Record<string, unknown>): Application {
  const out = { membershipType: String(raw.membershipType ?? "") } as Application;
  for (const k of Object.keys(TEXT_FIELDS) as TextField[]) {
    out[k] = applies(k, out.membershipType) && typeof raw[k] === "string" ? (raw[k] as string).trim().replace(/\r\n/g, "\n") : "";
  }
  for (const k of CHECKS) out[k] = truthy(raw[k]);
  return out;
}

function checkText(v: string, rule: Rule, optional: boolean): ErrorCode | undefined {
  if (!v) return optional ? undefined : "required";
  if (v.length > rule.max) return "tooLong";
  if (rule.kind === "email" && !EMAIL.test(v)) return "email";
  if (rule.kind === "phone" && !PHONE.test(v)) return "phone";
  if (rule.kind === "url" && !URLISH.test(v)) return "url";
  if (rule.kind === "date" && !DATE.test(v)) return "date";
  return undefined;
}

export function validate(a: Application, only?: FieldName[]): Errors {
  const errors: Errors = {};
  const want = (f: FieldName) => !only || only.includes(f);
  if (want("membershipType") && !isType(a.membershipType)) errors.membershipType = "required";
  for (const k of Object.keys(TEXT_FIELDS) as TextField[]) {
    if (!want(k) || !applies(k, a.membershipType)) continue;
    const e = checkText(a[k], TEXT_FIELDS[k], isOptional(k, a.membershipType));
    if (e) errors[k] = e;
  }
  for (const k of CHECKS) if (want(k) && !a[k]) errors[k] = "required";
  return errors;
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
