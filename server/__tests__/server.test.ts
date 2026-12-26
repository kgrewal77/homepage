import { describe, expect, it } from "vitest";
import { acceptedEncodings } from "../compression.ts";
import { hourlyLimit } from "../http.ts";
import { inlineScriptHashes, securityHeaders } from "../securityHeaders.ts";

describe("acceptedEncodings", () => {
  it("orders br before gzip and honours q=0 and *", () => {
    expect(acceptedEncodings("gzip, deflate, br")).toEqual(["br", "gzip"]);
    expect(acceptedEncodings("gzip;q=1, br;q=0")).toEqual(["gzip"]);
    expect(acceptedEncodings("*")).toEqual(["br", "gzip"]);
    expect(acceptedEncodings("*;q=0, gzip")).toEqual(["gzip"]);
    expect(acceptedEncodings(undefined)).toEqual([]);
  });
});

describe("hourlyLimit", () => {
  it("allows up to max per hour per key", () => {
    let t = 0;
    const allow = hourlyLimit(2, () => t);
    expect([allow("a"), allow("a"), allow("a"), allow("b")]).toEqual([true, true, false, true]);
    t = 3_600_001;
    expect(allow("a")).toBe(true);
  });
});

describe("security headers", () => {
  it("never allows unsafe-inline scripts", () => {
    const csp = securityHeaders(["sha256-abc"])["Content-Security-Policy"];
    expect(csp).toMatch(/script-src 'self' 'report-sample' 'sha256-abc'/);
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it("hashes inline code only, after normalising line endings", () => {
    const lf = `<script>a()\nb()</script><script src="/x.js"></script><script type="application/ld+json">{}</script>`;
    const crlf = lf.replace(/\n/g, "\r\n");
    expect(inlineScriptHashes(lf)).toHaveLength(1);
    expect(inlineScriptHashes(crlf)).toEqual(inlineScriptHashes(lf));
  });
});
