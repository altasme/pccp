import { describe, expect, it } from "vitest";
import { normalize, shortRef, STEPS, validate, validatePayment, normalizePayment } from "../src/lib/membership-form";
import { handleApi } from "../worker/api";

const good = {
  membershipType: "corporate", fullName: "Ana Cruz", position: "", email: "ana@example.com", phone: "+63 2 8123 4567",
  organization: "Example Trading Inc.", registrationNumber: "CS201912345", tin: "123-456-789-000", industry: "Logistics",
  address: "1 Example St, Makati", website: "", repName: "", repPosition: "", repEmail: "", repPhone: "",
  connection: "We import from Poland.", expectations: "Networking.", contribution: "Logistics expertise.",
  feesCommitment: true, declaration: true, privacyConsent: true,
};

describe("membership form validation", () => {
  it("accepts a complete application and leaves optional fields empty", () => {
    expect(validate(normalize(good))).toEqual({});
  });
  it("requires a membership type and flags malformed answers", () => {
    const e = validate(normalize({ ...good, membershipType: "gold", email: "nope", phone: "call me", website: "not a site", declaration: false, fullName: "  " }));
    expect(e).toMatchObject({ membershipType: "required", email: "email", phone: "phone", website: "url", declaration: "required", fullName: "required" });
  });
  it("adapts required fields to the membership type", () => {
    const individual = normalize({ ...good, membershipType: "individual", organization: "", registrationNumber: "", repName: "Someone" });
    expect(validate(individual)).toEqual({});
    expect(individual.repName).toBe(""); // a representative does not apply to individual members
    expect(validate(normalize({ ...good, membershipType: "institutional", registrationNumber: "", tin: "" }))).toEqual({});
    expect(validate(normalize({ ...good, organization: "", tin: "" }))).toMatchObject({ organization: "required", tin: "required" });
  });
  it("rejects over-long answers", () => {
    expect(validate(normalize({ ...good, connection: "x".repeat(3001) })).connection).toBe("tooLong");
  });
  it("validates one step at a time", () => {
    expect(Object.keys(validate(normalize({}), STEPS[0]))).toEqual(["membershipType"]);
    expect(Object.keys(validate(normalize({}), STEPS[3])).sort()).toEqual(["declaration", "feesCommitment", "privacyConsent"]);
  });
  it("drops unknown keys", () => {
    expect("admin" in normalize({ ...good, admin: "1" })).toBe(false);
  });
  it("checks a payment report", () => {
    const today = new Date("2026-12-21T12:00:00Z");
    expect(validatePayment(normalizePayment({ paidOn: "2026-12-20", bankReference: "BDO123" }), today)).toEqual({});
    expect(validatePayment(normalizePayment({ paidOn: "2027-05-01", bankReference: "" }), today)).toMatchObject({ paidOn: "date", bankReference: "required" });
    expect(shortRef("a1845fd1-37c1-4cf9-8ae4-335763563796")).toBe("PCCP-A1845FD1");
  });
});

describe("membership API", () => {
  const db = (changes = 1) => {
    const rows: { q: string; v: unknown[] }[] = [];
    return {
      rows,
      prepare: (q: string) => ({ bind: (...v: unknown[]) => ({ run: async () => { rows.push({ q, v }); return { meta: { changes } }; }, first: async <T,>() => ({ n: 0 }) as T }) }),
    };
  };
  const post = (body: object, path = "/api/membership-applications", headers: Record<string, string> = {}) =>
    new Request("https://pccp.example" + path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });
  const old = () => Date.now() - 60_000;

  it("stores a valid application with status new, awaiting payment, and returns a reference and token", async () => {
    const DB = db();
    const r = await handleApi(post({ ...good, locale: "en", startedAt: old() }), { DB });
    expect(r.status).toBe(201);
    const body = (await r.json()) as { id: string; reference: string; token: string };
    expect(body.reference).toBe(shortRef(body.id));
    expect(body.token.length).toBeGreaterThan(20);
    expect(DB.rows).toHaveLength(1);
    const v = DB.rows[0].v;
    expect(v.slice(3, 8)).toEqual(["en", "corporate", "Ana Cruz", "ana@example.com", "Example Trading Inc."]);
    expect(v[8]).toBe(3_000_000);
    expect(v).not.toContain(body.token); // only its hash is stored
  });
  it("refuses invalid data with field errors and stores nothing", async () => {
    const DB = db();
    const r = await handleApi(post({ ...good, email: "x", startedAt: old() }), { DB });
    expect(r.status).toBe(422);
    expect(((await r.json()) as { errors: object }).errors).toMatchObject({ email: "email" });
    expect(DB.rows).toHaveLength(0);
  });
  it("silently drops bot submissions", async () => {
    const DB = db();
    expect((await handleApi(post({ ...good, faxNumber: "x", startedAt: old() }), { DB })).status).toBe(200);
    expect((await handleApi(post({ ...good, startedAt: Date.now() }), { DB })).status).toBe(200);
    expect(DB.rows).toHaveLength(0);
  });
  it("blocks cross-origin posts and other methods", async () => {
    expect((await handleApi(post(good, undefined, { Origin: "https://evil.example" }), { DB: db() })).status).toBe(403);
    expect((await handleApi(new Request("https://pccp.example/api/membership-applications"), { DB: db() })).status).toBe(405);
  });
  it("redirects a no-JavaScript form post back to the apply page", async () => {
    const body = new URLSearchParams({ ...Object.fromEntries(Object.entries(good).map(([k, v]) => [k, v === true ? "on" : String(v)])), locale: "pl" });
    const r = await handleApi(new Request("https://pccp.example/api/membership-applications", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body }), { DB: db() });
    expect(r.status).toBe(303);
    expect(r.headers.get("Location")).toMatch(/^https:\/\/pccp\.example\/pl\/membership\/apply\/\?sent=PCCP-[0-9A-F]{8}#application-sent$/);
  });
  it("records a payment report only with the applicant's token", async () => {
    const id = "a1845fd1-37c1-4cf9-8ae4-335763563796";
    const ok = await handleApi(post({ id, token: "x".repeat(32), paidOn: "2026-12-01", bankReference: "BDO-99" }, "/api/membership-applications/payment"), { DB: db(1) });
    expect(ok.status).toBe(200);
    const wrong = await handleApi(post({ id, token: "y".repeat(32), paidOn: "2026-12-01", bankReference: "BDO-99" }, "/api/membership-applications/payment"), { DB: db(0) });
    expect(wrong.status).toBe(403);
    const missing = await handleApi(post({ id, paidOn: "2026-12-01", bankReference: "BDO-99" }, "/api/membership-applications/payment"), { DB: db(1) });
    expect(missing.status).toBe(403);
    const bad = await handleApi(post({ id, token: "x".repeat(32), paidOn: "soon", bankReference: "" }, "/api/membership-applications/payment"), { DB: db(1) });
    expect(bad.status).toBe(422);
  });
});
