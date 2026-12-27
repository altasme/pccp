// The membership application as data: steps, sections and fields that PCCP edits in the admin's form builder.
//
// One definition drives everything: the public form renders it (src/components/forms/MembershipForm.tsx), the API
// validates against it (worker/api.ts), and each stored application keeps a snapshot of the questions it answered, so
// the admin can show and export old applications correctly after the form changes. The built-in definition below is
// generated from the original copy and keeps the original field ids, so applications sent before the builder existed
// display exactly as before.
import enCopy from "../i18n/locales/en/membership.json";
import plCopy from "../i18n/locales/pl/membership.json";

export type Loc = { en: string; pl: string };
export type FieldType =
  | "text" | "textarea" | "email" | "phone" | "url" | "number" | "date"
  | "select" | "radio" | "checkboxes" | "consent" | "membershipType" | "content";
export type Option = { id: string; label: Loc; description?: Loc };
/** Fields the system relies on: they can be relabelled and moved, but not removed or retyped. */
export type SystemRole = "membershipType" | "fullName" | "email" | "organization" | "privacyConsent";

export type Field = {
  id: string;
  type: FieldType;
  label: Loc;
  help?: Loc;
  placeholder?: Loc;
  required: boolean;
  width?: "full" | "half";
  /** Character limit for text fields; largest value for numbers. */
  max?: number;
  /** Smallest value for numbers. */
  min?: number;
  rows?: number;
  options?: Option[];
  /** Membership type option ids this field shows for; empty or absent means every type. */
  showFor?: string[];
  /** Membership type option ids for which a required field becomes optional. */
  optionalFor?: string[];
  /** A different label or help text for a membership type. */
  labelFor?: Record<string, Loc>;
  helpFor?: Record<string, Loc>;
  system?: SystemRole;
  /** Consent checkbox that ends with a link to the Privacy Policy. */
  privacyLink?: boolean;
  autocomplete?: string;
};
export type Section = {
  id: string;
  title?: Loc;
  titleFor?: Record<string, Loc>;
  description?: Loc;
  /** An optional section, shown only when the applicant ticks this checkbox. */
  toggle?: Loc;
  showFor?: string[];
  fields: Field[];
};
export type Step = { id: string; title: Loc; intro?: Loc; kind?: "review"; sections: Section[] };
/** feeCentavos: the membership fee for every type, set in the builder's Payment step; absent means the original fee. */
export type FormDefinition = { schema: 1; steps: Step[]; feeCentavos?: number };

/** The original fee, PHP 30,000 (confirmed by the client on 2026-12-21), and the range the admin may set. */
export const DEFAULT_FEE_CENTAVOS = 3_000_000;
export const FEE_LIMITS = { min: 100_00, max: 1_000_000_00 } as const; // PHP 100 to PHP 1,000,000, whole pesos
export const feeOf = (d: FormDefinition): number => d.feeCentavos ?? DEFAULT_FEE_CENTAVOS;

export type Answers = Record<string, string | boolean | string[]>;
export type FormErrorCode = "required" | "requiredCheck" | "requiredChoice" | "email" | "phone" | "url" | "date" | "number" | "tooLong" | "choice";
export type FormErrors = Record<string, FormErrorCode>;

export const LIMITS = { steps: 8, sections: 12, fields: 80, options: 40, label: 400, help: 1200, text: 500, textarea: 6000, id: 40 } as const;
export const INPUT_TYPES: FieldType[] = ["text", "textarea", "email", "phone", "url", "number", "date", "select", "radio", "checkboxes", "consent", "membershipType"];
const CHOICE_TYPES: FieldType[] = ["select", "radio", "checkboxes", "membershipType"];
export const isChoice = (t: FieldType) => CHOICE_TYPES.includes(t);
export const isInput = (t: FieldType) => t !== "content";
export const DEFAULT_MAX: Partial<Record<FieldType, number>> = { text: 200, textarea: 3000, email: 254, phone: 40, url: 300 };
/** Hidden toggle values travel with the answers under this prefix (see Section.toggle). */
export const TOGGLE_PREFIX = "_show_";

/* ---------- The built-in form, from the original copy ---------- */

type Copy = typeof enCopy;
const both = (pick: (c: Copy) => string | undefined): Loc => ({ en: pick(enCopy) ?? "", pl: pick(plCopy as Copy) ?? "" });
type FormCopy = Copy["form"];
const f = (k: string) => both((c) => (c.form.fields as Record<string, string>)[k]);
const hint = (k: string) => both((c) => (c.form.hints as Record<string, string>)[k]);
const TYPES = ["corporate", "individual", "institutional"] as const;
function per(base: string, src: (k: string) => Loc, types: readonly string[] = TYPES): Record<string, Loc> | undefined {
  const out: Record<string, Loc> = {};
  for (const t of types) { const v = src(`${base}_${t}`); if (v.en) out[t] = v; }
  return Object.keys(out).length ? out : undefined;
}
function textField(id: string, type: FieldType, o: Partial<Field> = {}): Field {
  const h = hint(id);
  return { id, type, label: f(id), required: true, width: "half", max: DEFAULT_MAX[type], ...(h.en ? { help: h } : {}),
    ...(per(id, f) ? { labelFor: per(id, f) } : {}), ...(per(id, hint) ? { helpFor: per(id, hint) } : {}), ...o };
}

export function defaultForm(): FormDefinition {
  const fc = (c: Copy) => c.form as FormCopy;
  return {
    schema: 1,
    steps: [
      {
        id: "membership", title: both((c) => fc(c).steps.membership), intro: both((c) => fc(c).stepLede.membership),
        sections: [{
          id: "s_type",
          fields: [{
            id: "membershipType", type: "membershipType", system: "membershipType", required: true, label: both((c) => fc(c).type.legend),
            options: TYPES.map((t) => ({ id: t, label: both((c) => fc(c).type[t].name), description: both((c) => fc(c).type[t].body) })),
          }],
        }],
      },
      {
        id: "details", title: both((c) => fc(c).steps.details), intro: both((c) => fc(c).stepLede.details),
        sections: [
          { id: "s_you", title: both((c) => fc(c).group.you), fields: [
            textField("fullName", "text", { system: "fullName", autocomplete: "name" }),
            textField("position", "text", { required: false, autocomplete: "organization-title" }),
            textField("email", "email", { system: "email", autocomplete: "email" }),
            textField("phone", "phone", { autocomplete: "tel" }),
          ] },
          { id: "s_org", title: both((c) => fc(c).group.org.corporate),
            titleFor: { individual: both((c) => fc(c).group.org.individual), institutional: both((c) => fc(c).group.org.institutional) },
            fields: [
              textField("organization", "text", { system: "organization", width: "full", optionalFor: ["individual"], autocomplete: "organization" }),
              textField("registrationNumber", "text", { max: 100, optionalFor: ["individual", "institutional"] }),
              textField("tin", "text", { max: 50, optionalFor: ["institutional"] }),
              textField("industry", "text"),
              textField("website", "url", { required: false, autocomplete: "url" }),
              textField("address", "textarea", { max: 500, width: "full", rows: 3, autocomplete: "street-address" }),
            ] },
          { id: "s_rep", title: both((c) => fc(c).rep.legend), toggle: both((c) => fc(c).rep.hint), showFor: ["corporate", "institutional"], fields: [
            textField("repName", "text", { autocomplete: "off" }),
            textField("repPosition", "text", { required: false }),
            textField("repEmail", "email", { autocomplete: "off" }),
            textField("repPhone", "phone", { required: false, autocomplete: "off" }),
          ] },
        ],
      },
      {
        id: "motivation", title: both((c) => fc(c).steps.motivation), intro: both((c) => fc(c).stepLede.motivation),
        sections: [{ id: "s_motivation", fields: ["connection", "expectations", "contribution"].map((id) => textField(id, "textarea", { width: "full", rows: 5 })) }],
      },
      {
        id: "review", kind: "review", title: both((c) => fc(c).steps.review), intro: both((c) => fc(c).stepLede.review),
        sections: [{ id: "s_confirm", title: both((c) => fc(c).review.confirm), fields: [
          { id: "feesCommitment", type: "consent", required: true, label: f("feesCommitment") },
          { id: "declaration", type: "consent", required: true, label: f("declaration") },
          { id: "privacyConsent", type: "consent", required: true, label: f("privacyConsent"), system: "privacyConsent", privacyLink: true },
        ] }],
      },
    ],
  };
}

/* ---------- Reading a definition ---------- */

export const text = (l: Loc | undefined, locale: string) => (l ? (locale === "pl" && l.pl.trim() ? l.pl : l.en) : "");
export const allFields = (d: FormDefinition) => d.steps.flatMap((s) => s.sections.flatMap((sec) => sec.fields.map((field) => ({ field, section: sec, step: s }))));
export const typeField = (d: FormDefinition) => allFields(d).find((x) => x.field.type === "membershipType")?.field;
export const typeOptions = (d: FormDefinition) => typeField(d)?.options ?? [];
export const systemField = (d: FormDefinition, role: SystemRole) => allFields(d).find((x) => x.field.system === role)?.field;
export const inputFields = (d: FormDefinition) => allFields(d).filter((x) => isInput(x.field.type));

export const chosenType = (d: FormDefinition, a: Answers) => { const tf = typeField(d); const v = tf ? a[tf.id] : ""; return typeof v === "string" ? v : ""; };

/** Whether a section shows. Before a type is chosen, sections limited to some types stay hidden. */
export function sectionShown(sec: Section, a: Answers, type: string, ignoreToggle = false) {
  if (sec.showFor?.length && !sec.showFor.includes(type)) return false;
  return ignoreToggle || !sec.toggle || a[TOGGLE_PREFIX + sec.id] === true;
}
export function fieldShown(field: Field, sec: Section, a: Answers, type: string, ignoreToggle = false) {
  return sectionShown(sec, a, type, ignoreToggle) && (!field.showFor?.length || field.showFor.includes(type));
}
export const fieldRequired = (field: Field, type: string) => field.required && !(field.optionalFor?.length && field.optionalFor.includes(type));
export const labelOf = (field: Field, type: string, locale: string) => text(field.labelFor?.[type] ?? field.label, locale);
export const helpOf = (field: Field, type: string, locale: string) => text(field.helpFor?.[type] ?? field.help, locale);
export const titleOf = (sec: Section, type: string, locale: string) => text(sec.titleFor?.[type] ?? sec.title, locale);
export const maxOf = (field: Field) => field.max ?? DEFAULT_MAX[field.type] ?? (field.type === "number" ? undefined : 200);

/* ---------- Answers ---------- */

const truthy = (v: unknown) => v === true || v === "on" || v === "true" || v === "1";
const asList = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === "string" && v ? [v] : []);

/** Turns raw input (JSON or form fields) into answers for this definition. Unknown keys are dropped, and fields that
 *  do not show for the applicant (another membership type, an unticked optional section) are emptied. */
export function normalizeAnswers(d: FormDefinition, raw: Record<string, unknown>): Answers {
  const out: Answers = {};
  const tf = typeField(d);
  const type = tf && typeof raw[tf.id] === "string" ? String(raw[tf.id]) : "";
  for (const step of d.steps) for (const sec of step.sections) {
    if (sec.toggle) out[TOGGLE_PREFIX + sec.id] = truthy(raw[TOGGLE_PREFIX + sec.id]);
    for (const field of sec.fields) {
      if (!isInput(field.type)) continue;
      const shown = field.type === "membershipType" || fieldShown(field, sec, { ...out }, type);
      const v = raw[field.id];
      if (field.type === "consent") out[field.id] = shown && truthy(v);
      else if (field.type === "checkboxes") out[field.id] = shown ? [...new Set(asList(v))] : [];
      else out[field.id] = shown && typeof v === "string" ? v.trim().replace(/\r\n/g, "\n") : shown && typeof v === "number" ? String(v) : "";
    }
  }
  return out;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[0-9 ()./-]{6,40}$/;
const URLISH = /^(https?:\/\/)?[^\s/.]+\.[^\s]{2,}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const NUMBER = /^-?\d+([.,]\d+)?$/;

function checkField(field: Field, v: Answers[string], required: boolean): FormErrorCode | undefined {
  const ids = (field.options ?? []).map((o) => o.id);
  if (field.type === "consent") return required && v !== true ? "requiredCheck" : undefined;
  if (field.type === "checkboxes") {
    const list = Array.isArray(v) ? v : [];
    if (list.some((x) => !ids.includes(x))) return "choice";
    return required && list.length === 0 ? "requiredChoice" : undefined;
  }
  const s = typeof v === "string" ? v : "";
  if (!s) return required ? (isChoice(field.type) ? "requiredChoice" : "required") : undefined;
  if (isChoice(field.type)) return ids.includes(s) ? undefined : "choice";
  const max = maxOf(field);
  if (field.type !== "number" && max && s.length > max) return "tooLong";
  if (field.type === "email" && !EMAIL.test(s)) return "email";
  if (field.type === "phone" && !PHONE.test(s)) return "phone";
  if (field.type === "url" && !URLISH.test(s)) return "url";
  if (field.type === "date" && (!DATE.test(s) || Number.isNaN(Date.parse(s)))) return "date";
  if (field.type === "number") {
    if (!NUMBER.test(s)) return "number";
    const n = Number(s.replace(",", "."));
    if ((field.min !== undefined && n < field.min) || (field.max !== undefined && n > field.max)) return "number";
  }
  return undefined;
}

/** Errors by field id. `onlyStep` limits the check to one step (the browser checks a step before moving on). */
export function validateAnswers(d: FormDefinition, a: Answers, onlyStep?: number): FormErrors {
  const errors: FormErrors = {};
  const type = chosenType(d, a);
  d.steps.forEach((step, i) => {
    if (onlyStep !== undefined && onlyStep !== i) return;
    for (const sec of step.sections) for (const field of sec.fields) {
      if (!isInput(field.type)) continue;
      if (field.type !== "membershipType" && !fieldShown(field, sec, a, type)) continue;
      const e = checkField(field, a[field.id], field.type === "membershipType" ? true : fieldRequired(field, type));
      if (e) errors[field.id] = e;
    }
  });
  return errors;
}
export const stepOfField = (d: FormDefinition, id: string) => d.steps.findIndex((s) => s.sections.some((sec) => sec.fields.some((x) => x.id === id)));

/** Shows an answer as text: option labels instead of ids, Yes for a ticked box. */
export function answerText(field: Field, v: Answers[string] | undefined, locale: string): string {
  if (v === undefined || v === "" || v === false) return "";
  if (field.type === "consent") return v === true ? (locale === "pl" ? "Tak" : "Yes") : "";
  const opt = (id: string) => text(field.options?.find((o) => o.id === id)?.label, locale) || id;
  if (field.type === "checkboxes") return (Array.isArray(v) ? v : []).map(opt).join(", ");
  if (isChoice(field.type)) return opt(String(v));
  return String(v);
}

/* ---------- Snapshot stored with each application ---------- */

export type Snapshot = { v: number; sections: { title: string; fields: { id: string; label: string; type: FieldType; options?: Record<string, string> }[] }[]; types: Record<string, string> };

/** The questions an application answered, in English (the admin's language), kept with it in the database. */
export function snapshot(d: FormDefinition, version: number, type: string): Snapshot {
  const sections: Snapshot["sections"] = [];
  for (const step of d.steps) for (const sec of step.sections) {
    const fields = sec.fields.filter((x) => isInput(x.type) && x.type !== "membershipType").map((x) => ({
      // The public form ends this statement with a link; the snapshot keeps its words so the sentence is whole.
      id: x.id, label: labelOf(x, type, "en") + (x.privacyLink ? " Privacy Policy." : ""), type: x.type,
      ...(x.options?.length ? { options: Object.fromEntries(x.options.map((o) => [o.id, o.label.en])) } : {}),
    }));
    if (fields.length) sections.push({ title: titleOf(sec, type, "en") || step.title.en, fields });
  }
  return { v: version, sections, types: Object.fromEntries(typeOptions(d).map((o) => [o.id, o.label.en])) };
}

/* ---------- Checking a definition sent by the admin ---------- */

const ID = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;
function cleanLoc(v: unknown, max: number, need: boolean): Loc | string | undefined {
  if (v === undefined || v === null) return need ? "missing" : undefined;
  if (typeof v !== "object") return "shape";
  const o = v as Record<string, unknown>;
  const en = typeof o.en === "string" ? o.en.trim() : "";
  const pl = typeof o.pl === "string" ? o.pl.trim() : "";
  if (en.length > max || pl.length > max) return "tooLong";
  if (need && !en) return "missing";
  if (!en && !pl) return undefined;
  return { en, pl };
}
function cleanIds(v: unknown, allowed: string[]): string[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out = [...new Set(v.filter((x): x is string => typeof x === "string" && allowed.includes(x)))];
  return out.length ? out : undefined;
}
function cleanLocMap(v: unknown, allowed: string[], max: number): Record<string, Loc> | undefined {
  if (!v || typeof v !== "object") return undefined;
  const out: Record<string, Loc> = {};
  for (const [k, x] of Object.entries(v as Record<string, unknown>)) {
    if (!allowed.includes(k)) continue;
    const l = cleanLoc(x, max, false);
    if (l && typeof l === "object") out[k] = l;
  }
  return Object.keys(out).length ? out : undefined;
}
const intIn = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? Math.round(v) : undefined);

/** Returns a clean copy of a definition, or a short reason it cannot be used. Used by the builder before saving and by
 *  the Worker before storing, so a broken form can never be published. */
export function sanitizeForm(input: unknown): FormDefinition | string {
  if (!input || typeof input !== "object") return "shape";
  const steps = (input as { steps?: unknown }).steps;
  if (!Array.isArray(steps) || steps.length < 2 || steps.length > LIMITS.steps) return "steps";
  const ids = new Set<string>();
  const seen = (id: unknown, where: string): string | null => {
    if (typeof id !== "string" || !ID.test(id)) return `${where}: id`;
    if (ids.has(id)) return `${where}: duplicate id ${id}`;
    ids.add(id);
    return null;
  };
  // Membership type options first: other fields refer to them.
  const rawType = steps.flatMap((s: any) => (Array.isArray(s?.sections) ? s.sections : [])).flatMap((sec: any) => (Array.isArray(sec?.fields) ? sec.fields : [])).filter((x: any) => x?.type === "membershipType");
  if (rawType.length !== 1) return "membershipType: exactly one";
  const typeIds = (Array.isArray(rawType[0].options) ? rawType[0].options : []).map((o: any) => o?.id).filter((x: unknown): x is string => typeof x === "string");
  let fieldCount = 0;
  const out: FormDefinition = { schema: 1, steps: [] };
  for (const [si, s] of steps.entries()) {
    const sp = s as Record<string, unknown>;
    const e1 = seen(sp.id, `step ${si + 1}`); if (e1) return e1;
    const title = cleanLoc(sp.title, LIMITS.label, true); if (typeof title !== "object") return `step ${si + 1}: title`;
    const intro = cleanLoc(sp.intro, LIMITS.help, false); if (typeof intro === "string") return `step ${si + 1}: intro`;
    const review = sp.kind === "review";
    if (review !== (si === steps.length - 1)) return "review: last step";
    if (!Array.isArray(sp.sections) || sp.sections.length > LIMITS.sections) return `step ${si + 1}: sections`;
    const step: Step = { id: sp.id as string, title, ...(intro ? { intro } : {}), ...(review ? { kind: "review" as const } : {}), sections: [] };
    for (const [ci, c] of (sp.sections as unknown[]).entries()) {
      const cp = c as Record<string, unknown>;
      const where = `step ${si + 1}, section ${ci + 1}`;
      const e2 = seen(cp.id, where); if (e2) return e2;
      const st = cleanLoc(cp.title, LIMITS.label, false); if (typeof st === "string") return `${where}: title`;
      const sd = cleanLoc(cp.description, LIMITS.help, false); if (typeof sd === "string") return `${where}: description`;
      const tg = cleanLoc(cp.toggle, LIMITS.label, false); if (typeof tg === "string") return `${where}: toggle`;
      if (!Array.isArray(cp.fields)) return `${where}: fields`;
      const sec: Section = { id: cp.id as string, ...(st ? { title: st } : {}), ...(sd ? { description: sd } : {}), ...(tg ? { toggle: tg } : {}), fields: [] };
      const tf = cleanLocMap(cp.titleFor, typeIds, LIMITS.label); if (tf) sec.titleFor = tf;
      const sf = cleanIds(cp.showFor, typeIds); if (sf) sec.showFor = sf;
      for (const [fi, x] of (cp.fields as unknown[]).entries()) {
        const fp = x as Record<string, unknown>;
        const fw = `${where}, field ${fi + 1}`;
        if (++fieldCount > LIMITS.fields) return "fields: too many";
        const e3 = seen(fp.id, fw); if (e3) return e3;
        const type = fp.type as FieldType;
        if (![...INPUT_TYPES, "content"].includes(type)) return `${fw}: type`;
        const label = cleanLoc(fp.label, type === "consent" || type === "content" ? LIMITS.help : LIMITS.label, true); if (typeof label !== "object") return `${fw}: label`;
        const help = cleanLoc(fp.help, LIMITS.help, false); if (typeof help === "string") return `${fw}: help`;
        const ph = cleanLoc(fp.placeholder, LIMITS.label, false); if (typeof ph === "string") return `${fw}: placeholder`;
        const field: Field = { id: fp.id as string, type, label, required: type === "content" ? false : fp.required === true, ...(help ? { help } : {}), ...(ph ? { placeholder: ph } : {}) };
        if (fp.width === "half" && type !== "content" && type !== "consent" && type !== "membershipType") field.width = "half";
        else if (type !== "membershipType" && type !== "consent" && type !== "content") field.width = "full";
        if (["text", "textarea", "email", "phone", "url"].includes(type)) {
          const cap = type === "textarea" ? LIMITS.textarea : LIMITS.text;
          field.max = intIn(fp.max, 1, cap) ?? DEFAULT_MAX[type];
        }
        if (type === "number") { const mn = intIn(fp.min, -1e9, 1e9); const mx = intIn(fp.max, -1e9, 1e9); if (mn !== undefined) field.min = mn; if (mx !== undefined) field.max = mx; }
        if (type === "textarea") { const r = intIn(fp.rows, 2, 12); if (r) field.rows = r; }
        if (isChoice(type)) {
          if (!Array.isArray(fp.options) || fp.options.length < (type === "membershipType" ? 1 : 2) || fp.options.length > LIMITS.options) return `${fw}: choices`;
          const oids = new Set<string>();
          field.options = [];
          for (const [oi, o] of (fp.options as unknown[]).entries()) {
            const op = o as Record<string, unknown>;
            if (typeof op.id !== "string" || !ID.test(op.id) || oids.has(op.id)) return `${fw}, choice ${oi + 1}: id`;
            oids.add(op.id);
            const ol = cleanLoc(op.label, LIMITS.label, true); if (typeof ol !== "object") return `${fw}, choice ${oi + 1}: label`;
            const od = cleanLoc(op.description, LIMITS.help, false); if (typeof od === "string") return `${fw}, choice ${oi + 1}: description`;
            field.options.push({ id: op.id, label: ol, ...(od ? { description: od } : {}) });
          }
        }
        if (type === "membershipType") field.required = true;
        if (type !== "membershipType") {
          const show = cleanIds(fp.showFor, typeIds); if (show) field.showFor = show;
          if (field.required) { const opt = cleanIds(fp.optionalFor, typeIds); if (opt) field.optionalFor = opt; }
          const lf = cleanLocMap(fp.labelFor, typeIds, LIMITS.help); if (lf) field.labelFor = lf;
          const hf = cleanLocMap(fp.helpFor, typeIds, LIMITS.help); if (hf) field.helpFor = hf;
        }
        if (type === "consent" && fp.privacyLink === true) field.privacyLink = true;
        if (typeof fp.autocomplete === "string" && /^[a-z -]{1,40}$/.test(fp.autocomplete)) field.autocomplete = fp.autocomplete;
        if (typeof fp.system === "string" && ["membershipType", "fullName", "email", "organization", "privacyConsent"].includes(fp.system)) field.system = fp.system as SystemRole;
        sec.fields.push(field);
      }
      step.sections.push(sec);
    }
    out.steps.push(step);
  }
  // The system needs these: who applied, how to reach them, the type, and consent to process the data.
  const sys = (role: SystemRole, type: FieldType[]) => {
    const list = allFields(out).filter((x) => x.field.system === role);
    return list.length === 1 && type.includes(list[0].field.type) ? list[0].field : null;
  };
  const name = sys("fullName", ["text"]); if (!name) return "fullName: missing";
  const mail = sys("email", ["email"]); if (!mail) return "email: missing";
  const consent = sys("privacyConsent", ["consent"]); if (!consent) return "privacyConsent: missing";
  if (allFields(out).filter((x) => x.field.system === "organization").length > 1) return "organization: duplicate";
  for (const x of [name, mail, consent]) { x.required = true; delete x.showFor; delete x.optionalFor; }
  const t = typeField(out)!;
  t.system = "membershipType";
  if (stepOfField(out, t.id) === out.steps.length - 1) return "membershipType: not in the review step";
  const fee = (input as { feeCentavos?: unknown }).feeCentavos;
  if (fee !== undefined) {
    if (typeof fee !== "number" || !Number.isInteger(fee) || fee % 100 !== 0 || fee < FEE_LIMITS.min || fee > FEE_LIMITS.max) return "fee";
    if (fee !== DEFAULT_FEE_CENTAVOS) out.feeCentavos = fee;
  }
  return out;
}

/** A new unique id for something added in the builder. */
export function newId(prefix: string, taken: Set<string>) {
  for (;;) {
    const id = `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
    if (!taken.has(id)) return id;
  }
}
export const takenIds = (d: FormDefinition) => {
  const s = new Set<string>();
  for (const step of d.steps) { s.add(step.id); for (const sec of step.sections) { s.add(sec.id); for (const x of sec.fields) { s.add(x.id); x.options?.forEach((o) => s.add(o.id)); } } }
  return s;
};
