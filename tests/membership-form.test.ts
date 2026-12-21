import { describe, expect, it } from "vitest";
import { normalize, STEPS, validate } from "../src/lib/membership-form";
import { handleApi } from "../worker/api";

const good = {
  fullName: "Ana Cruz", email: "ana@example.com", organization: "Example Trading Inc.",
  phone: "+63 2 8123 4567", registrationNumber: "CS201912345", tin: "123-456-789-000", industry: "Logistics",
  address: "1 Example St, Makati", website: "", repName: "", repPosition: "", repEmail: "", repPhone: "",
  connection: "We import from Poland.", expectations: "Networking.", contribution: "Logistics expertise.",
  feesCommitment: true, declaration: true, privacyConsent: true,
};

describe("membership form validation", () => {
  it("accepts a complete application and leaves optional fields empty", () => {
    expect(validate(normalize(good))).toEqual({});
  });
  it("flags missing, malformed and unconfirmed fields", () => {
    const e = validate(normalize({ ...good, email: "nope", phone: "call me", website: "not a site", declaration: false, fullName: "  " }));
    expect(e).toMatchObject({ email: "email", phone: "phone", website: "url", declaration: "required", fullName: "required" });
  });
  it("rejects over-long answers", () => {
    expect(validate(normalize({ ...good, connection: "x".repeat(3001) })).connection).toBe("tooLong");
  });
  it("validates one step at a time", () => {
    const e = validate(normalize({}), STEPS[2]);
    expect(Object.keys(e).sort()).toEqual(["declaration", "feesCommitment", "privacyConsent"]);
  });
  it("drops unknown keys", () => {
    expect("admin" in normalize({ ...good, admin: "1" })).toBe(false);
  });
});

describe("membership API", () => {
  const db = () => {
    const rows: unknown[][] = [];
    return { rows, prepare: () => ({ bind: (...v: unknown[]) => ({ run: async () => { rows.push(v); return {}; }, first: async <T,>() => ({ n: 0 }) as T }) }) };
  };
  const post = (body: object, headers: Record<string, string> = {}) =>
    new Request("https://pccp.example/api/membership-applications", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body) });

  it("stores a valid application with status new", async () => {
    const DB = db();
    const r = await handleApi(post({ ...good, locale: "en", startedAt: Date.now() - 60_000 }), { DB });
    expect(r.status).toBe(201);
    expect(DB.rows.length).toBe(1);
    expect(DB.rows[0].slice(2, 5)).toEqual(["en", "Ana Cruz", "ana@example.com"]);
  });
  it("refuses invalid data with field errors and stores nothing", async () => {
    const DB = db();
    const r = await handleApi(post({ ...good, email: "x", startedAt: Date.now() - 60_000 }), { DB });
    expect(r.status).toBe(422);
    expect(((await r.json()) as { errors: object }).errors).toMatchObject({ email: "email" });
    expect(DB.rows.length).toBe(0);
  });
  it("silently drops bot submissions", async () => {
    const DB = db();
    expect((await handleApi(post({ ...good, faxNumber: "x", startedAt: Date.now() - 60_000 }), { DB })).status).toBe(200);
    expect((await handleApi(post({ ...good, startedAt: Date.now() }), { DB })).status).toBe(200);
    expect(DB.rows.length).toBe(0);
  });
  it("blocks cross-origin posts and other methods", async () => {
    expect((await handleApi(post(good, { Origin: "https://evil.example" }), { DB: db() })).status).toBe(403);
    expect((await handleApi(new Request("https://pccp.example/api/membership-applications"), { DB: db() })).status).toBe(405);
  });
  it("redirects a no-JavaScript form post back to the apply page", async () => {
    const body = new URLSearchParams({ ...Object.fromEntries(Object.entries(good).map(([k, v]) => [k, v === true ? "on" : String(v)])), locale: "pl" });
    const r = await handleApi(new Request("https://pccp.example/api/membership-applications", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body }), { DB: db() });
    expect(r.status).toBe(303);
    expect(r.headers.get("Location")).toBe("https://pccp.example/pl/membership/apply/?sent=1#application-sent");
  });
});
