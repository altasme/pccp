// Editing operations for the membership form builder. Every operation returns a new definition and leaves the one it
// was given untouched, so the builder can keep an undo history of whole definitions.
import {
  allFields, newId, sanitizeForm, takenIds,
  type Field, type FieldType, type FormDefinition, type Loc, type Option, type Section, type Step, feeOf } from "../../../src/lib/form-schema";

export type Selection = { kind: "step"; id: string } | { kind: "section"; id: string } | { kind: "field"; id: string } | null;
export const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
export const loc = (en: string, pl = ""): Loc => ({ en, pl });

/** What the palette offers, in the order shown. */
export const PALETTE: { type: FieldType | "section"; label: string; hint: string; group: "Text" | "Choices" | "Layout" }[] = [
  { type: "text", label: "Short answer", hint: "One line of text", group: "Text" },
  { type: "textarea", label: "Long answer", hint: "Several sentences", group: "Text" },
  { type: "email", label: "Email", hint: "Checked to look like an address", group: "Text" },
  { type: "phone", label: "Phone", hint: "Digits, spaces and +", group: "Text" },
  { type: "url", label: "Website", hint: "A web address", group: "Text" },
  { type: "number", label: "Number", hint: "With an optional range", group: "Text" },
  { type: "date", label: "Date", hint: "A date picker", group: "Text" },
  { type: "select", label: "Dropdown", hint: "Pick one from a list", group: "Choices" },
  { type: "radio", label: "Single choice", hint: "Pick one, all visible", group: "Choices" },
  { type: "checkboxes", label: "Multiple choice", hint: "Tick any number", group: "Choices" },
  { type: "consent", label: "Agreement", hint: "A box to tick, like a declaration", group: "Choices" },
  { type: "content", label: "Text block", hint: "Instructions, no answer", group: "Layout" },
  { type: "section", label: "Section", hint: "A titled group of questions", group: "Layout" },
];
export const TYPE_NAME: Record<FieldType, string> = {
  text: "Short answer", textarea: "Long answer", email: "Email", phone: "Phone", url: "Website", number: "Number", date: "Date",
  select: "Dropdown", radio: "Single choice", checkboxes: "Multiple choice", consent: "Agreement", membershipType: "Membership type", content: "Text block",
};
/** Types a question can switch between without losing its answers' meaning. */
export const SWITCHABLE: FieldType[][] = [["text", "textarea", "email", "phone", "url", "number", "date"], ["select", "radio", "checkboxes"]];

export function blankField(type: FieldType, taken: Set<string>): Field {
  const id = newId("q", taken);
  taken.add(id);
  const base: Field = { id, type, label: loc(type === "consent" ? "I confirm that …" : type === "content" ? "Add instructions or information for applicants here." : "New question"), required: type !== "content" && type !== "consent" ? false : type === "consent", width: "full" };
  if (type === "select" || type === "radio" || type === "checkboxes") {
    base.options = [1, 2].map((n) => { const oid = newId("o", taken); taken.add(oid); return { id: oid, label: loc(`Option ${n}`) }; });
  }
  if (type === "textarea") { base.rows = 4; base.max = 3000; }
  if (["text", "email", "phone", "url"].includes(type)) base.width = "half";
  if (type === "consent" || type === "content") delete base.width;
  return base;
}
export function blankSection(taken: Set<string>): Section {
  const id = newId("s", taken); taken.add(id);
  return { id, title: loc("New section"), fields: [] };
}
export function blankStep(taken: Set<string>): Step {
  const id = newId("p", taken); taken.add(id);
  return { id, title: loc("New step"), intro: loc(""), sections: [blankSection(taken)] };
}

/* ---------- Finding things ---------- */
export function locate(d: FormDefinition, id: string) {
  for (let si = 0; si < d.steps.length; si++) {
    const step = d.steps[si];
    if (step.id === id) return { kind: "step" as const, si, step };
    for (let ci = 0; ci < step.sections.length; ci++) {
      const sec = step.sections[ci];
      if (sec.id === id) return { kind: "section" as const, si, ci, step, sec };
      const fi = sec.fields.findIndex((f) => f.id === id);
      if (fi >= 0) return { kind: "field" as const, si, ci, fi, step, sec, field: sec.fields[fi] };
    }
  }
  return null;
}
export const stepIndexOf = (d: FormDefinition, sel: Selection) => (sel ? locate(d, sel.id)?.si ?? -1 : -1);

/* ---------- Operations ---------- */
type Edit = (d: FormDefinition) => void;
const apply = (d: FormDefinition, edit: Edit) => { const n = clone(d); edit(n); return n; };

export const updateField = (d: FormDefinition, id: string, patch: Partial<Field>) => apply(d, (n) => {
  const l = locate(n, id); if (l?.kind !== "field") return;
  Object.assign(l.field, patch);
  for (const [k, v] of Object.entries(patch)) if (v === undefined) delete (l.field as Record<string, unknown>)[k];
});
export const updateSection = (d: FormDefinition, id: string, patch: Partial<Section>) => apply(d, (n) => {
  const l = locate(n, id); if (l?.kind !== "section") return;
  Object.assign(l.sec, patch);
  for (const [k, v] of Object.entries(patch)) if (v === undefined) delete (l.sec as Record<string, unknown>)[k];
});
export const updateStep = (d: FormDefinition, id: string, patch: Partial<Step>) => apply(d, (n) => {
  const l = locate(n, id); if (l?.kind !== "step") return;
  Object.assign(l.step, patch);
});

/** Where something new goes: after the selected question, at the end of the selected section, or in the step shown. */
export type Target = { stepIndex: number; sectionId?: string; afterFieldId?: string; index?: number };

export function insertField(d: FormDefinition, field: Field, t: Target): FormDefinition {
  return apply(d, (n) => {
    const step = n.steps[Math.max(0, Math.min(t.stepIndex, n.steps.length - 1))];
    let sec = t.sectionId ? step.sections.find((s) => s.id === t.sectionId) : undefined;
    if (!sec) sec = step.sections[step.sections.length - 1];
    if (!sec) { sec = blankSection(takenIds(n)); delete sec.title; step.sections.push(sec); }
    let at = sec.fields.length;
    if (t.index !== undefined) at = Math.max(0, Math.min(t.index, sec.fields.length));
    else if (t.afterFieldId) { const i = sec.fields.findIndex((f) => f.id === t.afterFieldId); if (i >= 0) at = i + 1; }
    sec.fields.splice(at, 0, field);
  });
}
export function insertSection(d: FormDefinition, sec: Section, stepIndex: number, afterSectionId?: string): FormDefinition {
  return apply(d, (n) => {
    const step = n.steps[stepIndex];
    const i = afterSectionId ? step.sections.findIndex((s) => s.id === afterSectionId) : -1;
    step.sections.splice(i >= 0 ? i + 1 : step.sections.length, 0, sec);
  });
}
/** A new step goes before the review step, which always stays last. */
export function insertStep(d: FormDefinition, step: Step, at?: number): FormDefinition {
  return apply(d, (n) => { const max = n.steps.length - 1; n.steps.splice(Math.max(0, Math.min(at ?? max, max)), 0, step); });
}

export function removeItem(d: FormDefinition, id: string): FormDefinition {
  return apply(d, (n) => {
    const l = locate(n, id);
    if (!l) return;
    if (l.kind === "field") l.sec.fields.splice(l.fi, 1);
    else if (l.kind === "section") l.step.sections.splice(l.ci, 1);
    else n.steps.splice(l.si, 1);
  });
}

export function duplicateItem(d: FormDefinition, id: string): { def: FormDefinition; newId: string | null } {
  const n = clone(d);
  const l = locate(n, id);
  const taken = takenIds(n);
  const freshField = (f: Field): Field => {
    const c = clone(f); c.id = newId("q", taken); taken.add(c.id); delete c.system;
    if (c.type === "membershipType") return c;
    c.options = c.options?.map((o) => { const oid = newId("o", taken); taken.add(oid); return { ...o, id: oid }; });
    if (!c.options) delete c.options;
    c.label = { en: `${c.label.en} (copy)`, pl: c.label.pl ? `${c.label.pl} (kopia)` : "" };
    return c;
  };
  if (l?.kind === "field") {
    if (l.field.type === "membershipType") return { def: d, newId: null };
    const c = freshField(l.field);
    l.sec.fields.splice(l.fi + 1, 0, c);
    return { def: n, newId: c.id };
  }
  if (l?.kind === "section") {
    const c = clone(l.sec); c.id = newId("s", taken); taken.add(c.id);
    c.fields = l.sec.fields.filter((f) => !f.system && f.type !== "membershipType").map(freshField);
    if (c.title) c.title = { en: `${c.title.en} (copy)`, pl: c.title.pl ? `${c.title.pl} (kopia)` : "" };
    l.step.sections.splice(l.ci + 1, 0, c);
    return { def: n, newId: c.id };
  }
  return { def: d, newId: null };
}

/** Moves a question to a section and position (drag and drop, or the move buttons). */
export function moveField(d: FormDefinition, id: string, toSectionId: string, toIndex: number): FormDefinition {
  return apply(d, (n) => {
    const from = locate(n, id);
    const to = locate(n, toSectionId);
    if (from?.kind !== "field" || to?.kind !== "section") return;
    // Questions that answer the form's main purpose may not move into the review step's confirmations and back.
    const [f] = from.sec.fields.splice(from.fi, 1);
    let at = toIndex;
    if (from.sec.id === to.sec.id && from.fi < toIndex) at -= 1;
    to.sec.fields.splice(Math.max(0, Math.min(at, to.sec.fields.length)), 0, f);
  });
}
export function moveSection(d: FormDefinition, id: string, delta: number): FormDefinition {
  return apply(d, (n) => {
    const l = locate(n, id); if (l?.kind !== "section") return;
    const j = l.ci + delta;
    if (j < 0 || j >= l.step.sections.length) {
      // Past the edge of a step: move into the neighbouring step (never into or out of the review step).
      const sj = l.si + (delta < 0 ? -1 : 1);
      const target = n.steps[sj];
      if (!target || target.kind === "review" || l.step.kind === "review") return;
      l.step.sections.splice(l.ci, 1);
      if (delta < 0) target.sections.push(l.sec); else target.sections.unshift(l.sec);
      return;
    }
    l.step.sections.splice(l.ci, 1);
    l.step.sections.splice(j, 0, l.sec);
  });
}
export function moveStep(d: FormDefinition, id: string, delta: number): FormDefinition {
  return apply(d, (n) => {
    const l = locate(n, id); if (l?.kind !== "step" || l.step.kind === "review") return;
    const j = l.si + delta;
    if (j < 0 || j >= n.steps.length - 1) return;
    n.steps.splice(l.si, 1);
    n.steps.splice(j, 0, l.step);
  });
}
/** Moves a question up or down one place, crossing into the next section when it reaches the edge. */
export function nudgeField(d: FormDefinition, id: string, delta: number): FormDefinition {
  const l = locate(d, id);
  if (l?.kind !== "field") return d;
  const j = l.fi + delta;
  if (j >= 0 && j < l.sec.fields.length) return moveField(d, id, l.sec.id, delta > 0 ? j + 1 : j);
  // Past the edge of its section a question moves into the neighbouring section of the same step, never to another step.
  const next = l.step.sections[l.step.sections.findIndex((x) => x.id === l.sec.id) + (delta < 0 ? -1 : 1)];
  if (!next) return d;
  return moveField(d, id, next.id, delta < 0 ? next.fields.length : 0);
}

export function changeType(d: FormDefinition, id: string, type: FieldType): FormDefinition {
  const l = locate(d, id);
  if (l?.kind !== "field" || l.field.system) return d;
  const f = clone(l.field);
  f.type = type;
  const choice = ["select", "radio", "checkboxes"].includes(type);
  if (choice && !f.options?.length) {
    const taken = takenIds(d);
    f.options = [1, 2].map((k) => { const oid = newId("o", taken); taken.add(oid); return { id: oid, label: loc(`Option ${k}`) }; });
  }
  if (!choice) delete f.options;
  if (type === "textarea") { f.rows = f.rows ?? 4; f.max = Math.max(f.max ?? 0, 1000); f.width = "full"; } else delete f.rows;
  if (type === "number" || type === "date") { delete f.max; delete f.min; }
  if (["text", "email", "phone", "url"].includes(type)) f.max = Math.min(f.max ?? 200, 500);
  return apply(d, (n) => { const x = locate(n, id); if (x?.kind === "field") x.sec.fields[x.fi] = f; });
}

export function setOptions(d: FormDefinition, id: string, options: Option[]) { return updateField(d, id, { options }); }
export function newOption(d: FormDefinition, n: number): Option { const taken = takenIds(d); const oid = newId("o", taken); return { id: oid, label: loc(`Option ${n}`) }; }

/* ---------- Checking before publish ---------- */
export type Issue = { id: string; text: string };
/** Problems the builder can point at, in plain words, before the definition goes to the server. */
export function issues(d: FormDefinition): Issue[] {
  const out: Issue[] = [];
  d.steps.forEach((s, si) => {
    if (!s.title.en.trim()) out.push({ id: s.id, text: `Step ${si + 1} needs a title.` });
    for (const sec of s.sections) {
      if (!sec.fields.length) out.push({ id: sec.id, text: `A section in step ${si + 1} is empty. Add a question to it or remove it.` });
      if (sec.toggle && !sec.toggle.en.trim()) out.push({ id: sec.id, text: "An optional section needs the sentence applicants tick to open it." });
      for (const f of sec.fields) {
        const name = f.label.en.trim() ? `"${f.label.en.trim().slice(0, 50)}"` : "A question";
        if (!f.label.en.trim()) out.push({ id: f.id, text: `${f.type === "content" ? "A text block" : "A question"} in step ${si + 1} has no English text.` });
        if (["select", "radio", "checkboxes"].includes(f.type) && (f.options?.length ?? 0) < 2) out.push({ id: f.id, text: `${name} needs at least two choices.` });
        if (f.type === "membershipType" && (f.options?.length ?? 0) < 1) out.push({ id: f.id, text: "Offer at least one membership type." });
        f.options?.forEach((o, oi) => { if (!o.label.en.trim()) out.push({ id: f.id, text: `${name}: choice ${oi + 1} has no English text.` }); });
        if (f.type === "number" && f.min !== undefined && f.max !== undefined && f.min > f.max) out.push({ id: f.id, text: `${name}: the smallest value is larger than the largest.` });
      }
    }
  });
  if (!out.length) {
    const r = sanitizeForm(d);
    if (typeof r === "string") out.push({ id: d.steps[0].id, text: `The form cannot be published yet (${r}).` });
  }
  return out;
}

/** Texts still missing a Polish version. Applicants then see the English text. */
export function untranslated(d: FormDefinition): number {
  let n = 0;
  const c = (l?: Loc) => { if (l && l.en.trim() && !l.pl.trim()) n++; };
  for (const s of d.steps) {
    c(s.title); c(s.intro);
    for (const sec of s.sections) {
      c(sec.title); c(sec.description); c(sec.toggle);
      for (const f of sec.fields) { c(f.label); c(f.help); c(f.placeholder); f.options?.forEach((o) => { c(o.label); c(o.description); }); }
    }
  }
  return n;
}

/** A short plain-language comparison with the live form, for the publish dialog. */
export function changes(live: FormDefinition, next: FormDefinition) {
  const a = new Map(allFields(live).map((x) => [x.field.id, x.field]));
  const b = new Map(allFields(next).map((x) => [x.field.id, x.field]));
  const added = [...b.keys()].filter((k) => !a.has(k)).map((k) => b.get(k)!);
  const removed = [...a.keys()].filter((k) => !b.has(k)).map((k) => a.get(k)!);
  const edited = [...b.keys()].filter((k) => a.has(k) && JSON.stringify(a.get(k)) !== JSON.stringify(b.get(k))).map((k) => b.get(k)!);
  const structure = JSON.stringify(live.steps.map((s) => [s.id, s.title, s.intro, s.sections.map((x) => [x.id, x.title, x.description, x.toggle, x.showFor, x.fields.map((f) => f.id)])]))
    !== JSON.stringify(next.steps.map((s) => [s.id, s.title, s.intro, s.sections.map((x) => [x.id, x.title, x.description, x.toggle, x.showFor, x.fields.map((f) => f.id)])]));
  const fee = feeOf(live) !== feeOf(next) ? { from: feeOf(live), to: feeOf(next) } : null;
  return { added, removed, edited, structure, fee, any: added.length + removed.length + edited.length > 0 || structure || !!fee };
}
