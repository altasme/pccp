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

/** The applicant's own report of a bank transfer, sent from the payment screen after submission, with a receipt. */
export const PAYMENT_FIELDS = {
  paidOn: { max: 10, kind: "date" },
  payerName: { max: 200, optional: true },
} as const satisfies Record<string, Rule>;

/** The payment receipt: a photo, screenshot or PDF of the transfer confirmation, checked by its first bytes. */
export const RECEIPT = {
  field: "receipt",
  maxBytes: 10 * 1024 * 1024,
  accept: "image/jpeg,image/png,image/webp,application/pdf",
  types: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" } as Record<string, string>,
} as const;
export type ReceiptError = "receiptMissing" | "receiptType" | "receiptSize";

/** The real type of a receipt from its first bytes, or null when it is not one of the accepted kinds. */
export function sniffReceipt(head: Uint8Array): keyof typeof RECEIPT.types | null {
  const at = (sig: number[], off = 0) => sig.every((b, i) => head[off + i] === b);
  if (at([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (at([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (at([0x52, 0x49, 0x46, 0x46]) && at([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  if (at([0x25, 0x50, 0x44, 0x46, 0x2d])) return "application/pdf"; // %PDF-
  return null;
}

/** Checks a chosen receipt in the browser before it is sent: presence, size and the file's declared type. */
export function checkReceiptFile(file: { size: number; type: string } | null | undefined): ReceiptError | null {
  if (!file || !file.size) return "receiptMissing";
  if (file.size > RECEIPT.maxBytes) return "receiptSize";
  if (file.type && !(file.type in RECEIPT.types)) return "receiptType";
  return null;
}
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
