import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { NEWS } from "../src/content/news";
import { MEMBERSHIP_CATEGORIES, MEMBERSHIP_BENEFITS } from "../src/content/pages/membership";

const LOC = "src/i18n/locales";
const ns = readdirSync(join(LOC, "en")).filter((f) => f.endsWith(".json"));
const flat = (o: unknown, p = ""): string[] =>
  o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => flat(v, p ? `${p}.${k}` : k)) : [p];
const strings = (o: unknown): string[] =>
  typeof o === "string" ? [o] : o && typeof o === "object" ? Object.values(o).flatMap(strings) : [];
const base = (k: string) => k.replace(/_(one|few|many|other)$/, "");

describe("i18n", () => {
  for (const f of ns) {
    it(`${f}: Polish has every English key`, () => {
      const en = new Set(flat(JSON.parse(readFileSync(join(LOC, "en", f), "utf8"))).map(base));
      const pl = new Set(flat(JSON.parse(readFileSync(join(LOC, "pl", f), "utf8"))).map(base));
      expect([...en].filter((k) => !pl.has(k))).toEqual([]);
      expect([...pl].filter((k) => !en.has(k))).toEqual([]);
    });
    it(`${f}: no dashes, no empty strings`, () => {
      for (const l of ["en", "pl"]) {
        for (const s of strings(JSON.parse(readFileSync(join(LOC, l, f), "utf8")))) {
          expect(s).not.toMatch(/[\u2013\u2014]/);
          expect(s.trim()).not.toBe("");
        }
      }
    });
  }
});

describe("content", () => {
  it("news slugs are unique and url safe", () => {
    const slugs = NEWS.map((n) => n.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });
  it("news has no dashes", () => {
    expect(JSON.stringify(NEWS)).not.toMatch(/[\u2013\u2014]/);
  });
  it("membership shows only the client-confirmed fee and invents no eligibility", () => {
    // One membership type, PHP 30,000 (confirmed by the client on 2026-12-21).
    expect(MEMBERSHIP_CATEGORIES).toHaveLength(1);
    for (const c of MEMBERSHIP_CATEGORIES) {
      expect(c.fee).toEqual({ en: "PHP 30,000", pl: "30 000 PHP" });
      expect(c.eligibility).toBeNull();
    }
    expect(MEMBERSHIP_BENEFITS).toHaveLength(4);
  });
});
