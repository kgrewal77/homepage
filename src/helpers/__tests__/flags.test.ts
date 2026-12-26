import { describe, expect, it } from "vitest";
import { parseFlags, resolveFlags } from "../flags.ts";

describe("flags", () => {
  it("parses on and off", () => {
    expect(parseFlags("a, -b,,c")).toEqual({ a: true, b: false, c: true });
  });

  it("address beats build beats defaults, and is saved", () => {
    const { flags, store } = resolveFlags({
      url: "a",
      stored: null,
      build: "-a,b",
      defaults: { a: false, b: false, c: true },
    });
    expect(flags).toEqual({ a: true, b: true, c: true });
    expect(store).toBe("a");
  });

  it("keeps stored flags until reset", () => {
    expect(resolveFlags({ url: null, stored: "x", build: undefined }).flags.x).toBe(true);
    const reset = resolveFlags({ url: "reset", stored: "x", build: undefined });
    expect(reset.flags.x).toBeUndefined();
    expect(reset.store).toBeNull();
  });
});
