// Membership application: one field list and one validator, shared by the form in the browser and the Worker API
// (worker/api.ts), so the two can never disagree. Fields follow PCCP's own Google Form (2026), supplied by the client.

// PCCP has one membership (fee PHP 30,000, confirmed by the client on 2026-12-21). The Google Form's three types
// (local, foreign, supporting) are no longer offered, so the form has no type choice.

/** Text fields, in form order. `max` is a character limit; `optional` fields may be empty. */
export const TEXT_FIELDS = {
  fullName: { max: 200 },
  email: { max: 254, kind: "email" },
  organization: { max: 200 },
  phone: { max: 40, kind: "phone" },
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
} as const satisfies Record<string, { max: number; optional?: boolean; kind?: "email" | "phone" | "url"; long?: boolean }>;

export type TextField = keyof typeof TEXT_FIELDS;
export const CHECKS = ["feesCommitment", "declaration", "privacyConsent"] as const;
export type CheckField = (typeof CHECKS)[number];
export type FieldName = TextField | CheckField;

/** The three steps of the form. Validation runs per step in the browser and on everything in the Worker. */
export const STEPS: FieldName[][] = [
  ["fullName", "email", "organization", "phone", "registrationNumber", "tin", "industry", "address", "website"],
  ["repName", "repPosition", "repEmail", "repPhone", "connection", "expectations", "contribution"],
  ["feesCommitment", "declaration", "privacyConsent"],
];

export type Application = Record<TextField, string> & Record<CheckField, boolean>;
export type ErrorCode = "required" | "email" | "phone" | "url" | "tooLong" | "invalid";
export type Errors = Partial<Record<FieldName, ErrorCode>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9 ()./-]{6,40}$/;
const URLISH = /^(https?:\/\/)?[^\s/.]+\.[^\s]{2,}$/i;

const truthy = (v: unknown) => v === true || v === "on" || v === "true" || v === "1";

/** Turns raw input (JSON body or form fields) into a trimmed application. Unknown keys are dropped. */
export function normalize(raw: Record<string, unknown>): Application {
  const out = {} as Application;
  for (const k of Object.keys(TEXT_FIELDS) as TextField[]) out[k] = typeof raw[k] === "string" ? (raw[k] as string).trim().replace(/\r\n/g, "\n") : "";
  for (const k of CHECKS) out[k] = truthy(raw[k]);
  return out;
}

export function validate(a: Application, only?: FieldName[]): Errors {
  const errors: Errors = {};
  const want = (f: FieldName) => !only || only.includes(f);
  for (const [k, rule] of Object.entries(TEXT_FIELDS) as [TextField, (typeof TEXT_FIELDS)[TextField]][]) {
    if (!want(k)) continue;
    const v = a[k];
    if (!v) { if (!("optional" in rule && rule.optional)) errors[k] = "required"; continue; }
    if (v.length > rule.max) { errors[k] = "tooLong"; continue; }
    const kind = "kind" in rule ? rule.kind : undefined;
    if (kind === "email" && !EMAIL.test(v)) errors[k] = "email";
    else if (kind === "phone" && !PHONE.test(v)) errors[k] = "phone";
    else if (kind === "url" && !URLISH.test(v)) errors[k] = "url";
  }
  for (const k of CHECKS) if (want(k) && !a[k]) errors[k] = "required";
  return errors;
}

/** Hidden field that people never fill; bots often do. */
export const HONEYPOT = "faxNumber";
/** Submissions sent sooner than this after the form opened are treated as automated. */
export const MIN_FILL_MS = 4000;
export const API_PATH = "/api/membership-applications";
