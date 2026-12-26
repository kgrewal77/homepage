import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BREAKPOINTS } from "../../src/helpers/breakpoints.ts";

describe("breakpoints", () => {
  it("match the --breakpoint-* tokens in index.css", () => {
    const css = readFileSync(new URL("../../src/index.css", import.meta.url), "utf8");
    const tokens = Object.fromEntries(
      [...css.matchAll(/--breakpoint-(\w+):\s*([\d.]+)rem/g)].map((m) => [m[1], Number(m[2])]),
    );
    expect(tokens).toEqual(BREAKPOINTS);
  });
});
