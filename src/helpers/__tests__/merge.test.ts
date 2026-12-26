import { describe, expect, it } from "vitest";
import { mergeContent, shapeDiff } from "../merge.ts";

describe("mergeContent", () => {
  const base = { a: "A", nested: { b: "B", list: ["x", "y"] }, n: 1 };

  it("falls back to the base for missing keys", () => {
    expect(mergeContent(base, { a: "Á" })).toEqual({ ...base, a: "Á" });
  });

  it("ignores extra keys and type mismatches", () => {
    expect(mergeContent(base, { extra: "?", n: "one", nested: { b: 2 } })).toEqual(base);
  });

  it("merges arrays item by item", () => {
    expect(mergeContent(base, { nested: { list: ["X"] } }).nested.list).toEqual(["X", "y"]);
  });
});

describe("shapeDiff", () => {
  it("reports extra keys and type mismatches", () => {
    expect(shapeDiff({ a: "x", b: { c: "y" } }, { a: 1, z: "?", b: { c: "ok" } })).toEqual([
      "a.: expected string",
      "z: extra key",
    ]);
  });

  it("accepts a matching shape", () => {
    expect(shapeDiff({ a: ["x"], b: { c: 1 } }, { a: ["p", "q"], b: { c: 2 } })).toEqual([]);
  });
});
