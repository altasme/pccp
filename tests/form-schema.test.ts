import { describe, expect, it } from "vitest";
import {
  DEFAULT_FEE_CENTAVOS, feeOf,
  defaultForm, normalizeAnswers, sanitizeForm, snapshot, validateAnswers, answerText, TOGGLE_PREFIX, typeOptions,
  type FormDefinition,
} from "../src/lib/form-schema";

const good = {
  membershipType: "corporate", fullName: "Ana Cruz", position: "", email: "ana@example.com", phone: "+63 2 8123 4567",
  organization: "Example Trading Inc.", registrationNumber: "CS201912345", tin: "123-456-789-000", industry: "Logistics",
  address: "1 Example St, Makati", website: "", connection: "We import from Poland.", expectations: "Networking.", contribution: "Logistics expertise.",
  feesCommitment: true, declaration: true, privacyConsent: true,
};
const def = defaultForm();
const check = (raw: Record<string, unknown>, d: FormDefinition = def, step?: number) => validateAnswers(d, normalizeAnswers(d, raw), step);
const clone = <T,>(v: T) => JSON.parse(JSON.stringify(v)) as T;

describe("built-in form", () => {
  it("keeps the original questions, ids and copy", () => {
    expect(def.steps.map((s) => s.id)).toEqual(["membership", "details", "motivation", "review"]);
    expect(typeOptions(def).map((o) => o.id)).toEqual(["corporate", "individual", "institutional"]);
    expect(def.steps[1].sections[1].fields.find((f) => f.id === "organization")?.labelFor?.individual?.en).toBe("Company or business name");
    expect(def.steps[0].title.pl).toBe("Członkostwo");
    expect(sanitizeForm(def)).toEqual(def);
  });
  it("accepts a complete application and flags malformed answers", () => {
    expect(check(good)).toEqual({});
    expect(check({ ...good, membershipType: "gold", email: "nope", phone: "call me", website: "not a site", declaration: false, fullName: " " }))
      .toMatchObject({ membershipType: "choice", email: "email", phone: "phone", website: "url", declaration: "requiredCheck", fullName: "required" });
  });
  it("adapts required fields to the membership type", () => {
    expect(check({ ...good, membershipType: "individual", organization: "", registrationNumber: "" })).toEqual({});
    expect(check({ ...good, membershipType: "institutional", registrationNumber: "", tin: "" })).toEqual({});
    expect(check({ ...good, organization: "", tin: "" })).toMatchObject({ organization: "required", tin: "required" });
  });
  it("only asks for the contact person when the optional section is opened, and never for individuals", () => {
    expect(check({ ...good, [TOGGLE_PREFIX + "s_rep"]: true })).toMatchObject({ repName: "required", repEmail: "required" });
    const a = normalizeAnswers(def, { ...good, membershipType: "individual", [TOGGLE_PREFIX + "s_rep"]: true, repName: "Someone" });
    expect(a.repName).toBe("");
  });
  it("validates one step at a time and rejects over-long answers", () => {
    expect(Object.keys(check({}, def, 0))).toEqual(["membershipType"]);
    expect(Object.keys(check({}, def, 3)).sort()).toEqual(["declaration", "feesCommitment", "privacyConsent"]);
    expect(check({ ...good, connection: "x".repeat(3001) }).connection).toBe("tooLong");
  });
  it("drops unknown keys", () => {
    expect("admin" in normalizeAnswers(def, { ...good, admin: "1" })).toBe(false);
  });
});

describe("edited forms", () => {
  const edited = () => {
    const d = clone(def);
    d.steps[2].sections[0].fields.push(
      { id: "f_size", type: "select", label: { en: "Company size", pl: "" }, required: true, width: "half", options: [{ id: "o_s", label: { en: "Small", pl: "" } }, { id: "o_l", label: { en: "Large", pl: "" } }] },
      { id: "f_topics", type: "checkboxes", label: { en: "Topics", pl: "" }, required: false, width: "full", options: [{ id: "o_a", label: { en: "Trade", pl: "" } }, { id: "o_b", label: { en: "Events", pl: "" } }] },
      { id: "f_staff", type: "number", label: { en: "Staff", pl: "" }, required: false, width: "half", min: 1, max: 100000 },
      { id: "f_corp", type: "text", label: { en: "Only corporate", pl: "" }, required: true, width: "half", max: 50, showFor: ["corporate"] },
    );
    return d;
  };
  it("validates new field types and their logic", () => {
    const d = edited();
    expect(sanitizeForm(d)).not.toBeTypeOf("string");
    expect(check(good, d)).toMatchObject({ f_size: "requiredChoice", f_corp: "required" });
    expect(check({ ...good, f_size: "o_x" }, d).f_size).toBe("choice");
    expect(check({ ...good, f_size: "o_s", f_corp: "Yes", f_topics: ["o_a", "o_b"], f_staff: "12" }, d)).toEqual({});
    expect(check({ ...good, f_size: "o_s", f_corp: "Yes", f_staff: "0" }, d).f_staff).toBe("number");
    expect(check({ ...good, membershipType: "individual", organization: "", registrationNumber: "", f_size: "o_l" }, d)).toEqual({});
    const field = d.steps[2].sections[0].fields.find((f) => f.id === "f_topics")!;
    expect(answerText(field, ["o_a", "o_b"], "en")).toBe("Trade, Events");
  });
  it("refuses a form the system cannot work with", () => {
    const noEmail = clone(def); noEmail.steps[1].sections[0].fields = noEmail.steps[1].sections[0].fields.filter((f) => f.id !== "email");
    expect(sanitizeForm(noEmail)).toBe("email: missing");
    const noConsent = clone(def); noConsent.steps[3].sections[0].fields.pop();
    expect(sanitizeForm(noConsent)).toBe("privacyConsent: missing");
    const dup = clone(def); dup.steps[2].sections[0].fields[1].id = "connection";
    expect(sanitizeForm(dup)).toMatch(/duplicate id/);
    const oneChoice = edited(); oneChoice.steps[2].sections[0].fields[3].options!.pop();
    expect(sanitizeForm(oneChoice)).toMatch(/choices/);
    const reviewFirst = clone(def); reviewFirst.steps.reverse();
    expect(sanitizeForm(reviewFirst)).toBe("review: last step");
    expect(sanitizeForm({ steps: "x" })).toBe("steps");
  });
  it("keeps the system fields required and strips unknown properties", () => {
    const d = clone(def) as FormDefinition & { extra?: string };
    const email = d.steps[1].sections[0].fields.find((f) => f.id === "email")!;
    email.required = false; (email as unknown as Record<string, unknown>).evil = "<script>";
    const clean = sanitizeForm(d) as FormDefinition;
    const e2 = clean.steps[1].sections[0].fields.find((f) => f.id === "email")!;
    expect(e2.required).toBe(true);
    expect("evil" in e2).toBe(false);
  });
  it("snapshots the questions in English for the admin", () => {
    const s = snapshot(edited(), 3, "individual");
    expect(s.v).toBe(3);
    expect(s.types.corporate).toBe("Corporate Member");
    const org = s.sections.flatMap((x) => x.fields).find((f) => f.id === "organization");
    expect(org?.label).toBe("Company or business name");
    expect(s.sections.flatMap((x) => x.fields).find((f) => f.id === "f_size")?.options).toEqual({ o_s: "Small", o_l: "Large" });
  });
  it("keeps the fee within whole pesos and the allowed range", () => {
    const d = defaultForm();
    expect(feeOf(d)).toBe(DEFAULT_FEE_CENTAVOS);
    const ok = sanitizeForm({ ...d, feeCentavos: 3_500_000 });
    expect(typeof ok === "object" && feeOf(ok)).toBe(3_500_000);
    for (const bad of [3_500_050, 50, 2_000_000_000, -100, "35000", 1.5]) expect(sanitizeForm({ ...d, feeCentavos: bad })).toBe("fee");
    const same = sanitizeForm({ ...d, feeCentavos: DEFAULT_FEE_CENTAVOS });
    expect(typeof same === "object" && "feeCentavos" in same).toBe(false); // the original fee is not stored twice
  });
});
