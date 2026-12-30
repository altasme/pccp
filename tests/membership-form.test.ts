import { describe, expect, it } from "vitest";
import { RECEIPT, checkReceiptFile, shortRef, sniffReceipt, validatePayment, normalizePayment } from "../src/lib/membership-form";
import { handleApi } from "../worker/api";

const good = {
  membershipType: "corporate", fullName: "Ana Cruz", position: "", email: "ana@example.com", phone: "+63 2 8123 4567",
  organization: "Example Trading Inc.", registrationNumber: "CS201912345", tin: "123-456-789-000", industry: "Logistics",
  address: "1 Example St, Makati", website: "", repName: "", repPosition: "", repEmail: "", repPhone: "",
  connection: "We import from Poland.", expectations: "Networking.", contribution: "Logistics expertise.",
  feesCommitment: true, declaration: true, privacyConsent: true,
};

describe("payment report", () => {
  it("checks a payment report", () => {
    const today = new Date("2026-12-21T12:00:00Z");
    expect(validatePayment(normalizePayment({ paidOn: "2026-12-20" }), today)).toEqual({});
    expect(validatePayment(normalizePayment({ paidOn: "2027-05-01" }), today)).toMatchObject({ paidOn: "date" });
    expect(normalizePayment({ paidOn: "2026-12-20", bankReference: "BDO123" })).not.toHaveProperty("bankReference");
    expect(shortRef("a1845fd1-37c1-4cf9-8ae4-335763563796")).toBe("PCCP-A1845FD1");
  });
  it("accepts only real images and PDFs as receipts", () => {
    expect(sniffReceipt(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffReceipt(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(sniffReceipt(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
    expect(sniffReceipt(new TextEncoder().encode("%PDF-1.7"))).toBe("application/pdf");
    expect(sniffReceipt(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffReceipt(new TextEncoder().encode("<html>"))).toBeNull();
    expect(checkReceiptFile(null)).toBe("receiptMissing");
    expect(checkReceiptFile({ size: RECEIPT.maxBytes + 1, type: "image/png" })).toBe("receiptSize");
    expect(checkReceiptFile({ size: 10, type: "image/svg+xml" })).toBe("receiptType");
    expect(checkReceiptFile({ size: 10, type: "application/pdf" })).toBeNull();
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
  const media = () => {
    const objects = new Map<string, { bytes: ArrayBuffer; opts: unknown }>();
    return { objects, put: async (k: string, bytes: ArrayBuffer, opts?: unknown) => { objects.set(k, { bytes, opts }); }, delete: async (k: string | string[]) => { for (const x of [k].flat()) objects.delete(x); } };
  };
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
  const payment = (fields: Record<string, string>, file?: Blob | null, name = "receipt.png") => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) fd.set(k, v);
    if (file) fd.set("receipt", file, name);
    return new Request("https://pccp.example/api/membership-applications/payment", { method: "POST", body: fd });
  };
  it("records a payment report with a receipt, only with the applicant's token", async () => {
    const id = "a1845fd1-37c1-4cf9-8ae4-335763563796";
    const png = () => new Blob([PNG], { type: "image/png" });
    const MEDIA = media();
    const DB = db(1);
    const ok = await handleApi(payment({ id, token: "x".repeat(32), paidOn: "2026-12-01" }, png()), { DB, MEDIA });
    expect(ok.status).toBe(200);
    expect(MEDIA.objects.size).toBe(1);
    const key = [...MEDIA.objects.keys()][0];
    expect(key).toMatch(new RegExp(`^receipts/${id}/[0-9a-f-]{36}\\.png$`));
    const update = DB.rows.find((r) => r.q.includes("UPDATE membership_applications"))!;
    expect(JSON.parse(update.v[3] as string)).toMatchObject({ key, name: "receipt.png", type: "image/png", size: PNG.length });

    const wrong = await handleApi(payment({ id, token: "y".repeat(32), paidOn: "2026-12-01" }, png()), { DB: db(0), MEDIA: media() });
    expect(wrong.status).toBe(403);
    const missing = await handleApi(payment({ id, paidOn: "2026-12-01" }, png()), { DB: db(1), MEDIA: media() });
    expect(missing.status).toBe(403);
    const noFile = await handleApi(payment({ id, token: "x".repeat(32), paidOn: "2026-12-01" }, null), { DB: db(1), MEDIA: media() });
    expect(noFile.status).toBe(422);
    expect(await noFile.json()).toMatchObject({ errors: { receipt: "receiptMissing" } });
    // A page disguised as an image is refused by its content, whatever its name or declared type.
    const fake = await handleApi(payment({ id, token: "x".repeat(32), paidOn: "2026-12-01" }, new Blob(["<html><script>"], { type: "image/png" }), "x.png"), { DB: db(1), MEDIA: media() });
    expect(await fake.json()).toMatchObject({ errors: { receipt: "receiptType" } });
    const bad = await handleApi(payment({ id, token: "x".repeat(32), paidOn: "soon" }, png()), { DB: db(1), MEDIA: media() });
    expect(bad.status).toBe(422);
    const json = await handleApi(post({ id, token: "x".repeat(32), paidOn: "2026-12-01" }, "/api/membership-applications/payment"), { DB: db(1), MEDIA: media() });
    expect(json.status).toBe(415);
  });

});
