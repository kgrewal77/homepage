import { describe, expect, it } from "vitest";
import { escapeHtml, format, jsonForScript, summarise } from "../html.ts";

describe("html helpers", () => {
  it("escapes markup characters", () => {
    expect(escapeHtml(`<a href="x">Tom & 'Jerry'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;",
    );
  });

  it("keeps </script> out of JSON-LD", () => {
    expect(jsonForScript({ a: "</script>" })).not.toContain("</");
  });

  it("fills placeholders and leaves unknown ones", () => {
    expect(format("© {year} {name} {x}", { year: 2026, name: "K" })).toBe("© 2026 K {x}");
  });

  it("summarises on a word boundary", () => {
    const long = "word ".repeat(60);
    const out = summarise(long, 160);
    expect(out.length).toBeLessThanOrEqual(160);
    expect(out.endsWith("…")).toBe(true);
    expect(summarise("short", 160)).toBe("short");
  });
});
