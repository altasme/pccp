// "/" goes straight to a language with no screen in between (worker/serve.ts).
import { describe, expect, it } from "vitest";
import { languageRedirect } from "../worker/serve";

const go = (headers: Record<string, string>, path = "/") => {
  const req = new Request(`https://pccp.test${path}`, { headers });
  return languageRedirect(req, new URL(req.url));
};

describe("root redirect", () => {
  it("uses the saved language first, then the browser language, then English", () => {
    expect(go({ Cookie: "a=1; pccp-locale=pl", "Accept-Language": "en-US,en" }).headers.get("Location")).toBe("https://pccp.test/pl/");
    expect(go({ "Accept-Language": "pl-PL,pl;q=0.9,en;q=0.8" }).headers.get("Location")).toBe("https://pccp.test/pl/");
    expect(go({ "Accept-Language": "fil-PH,en;q=0.8,pl;q=0.5" }).headers.get("Location")).toBe("https://pccp.test/en/");
    expect(go({}).headers.get("Location")).toBe("https://pccp.test/en/");
  });
  it("is a temporary, uncached redirect that keeps the query string", () => {
    const r = go({}, "/?utm_source=x");
    expect(r.status).toBe(302);
    expect(r.headers.get("Location")).toBe("https://pccp.test/en/?utm_source=x");
    expect(r.headers.get("Vary")).toContain("Accept-Language");
  });
});
