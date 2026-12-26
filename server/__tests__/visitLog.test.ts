import { describe, expect, it } from "vitest";
import { visitLine } from "../visitLog.ts";

const visit = "0123456789abcdef";

describe("visitLine", () => {
  it("accepts a view with a ref tag and referrer", () => {
    expect(visitLine({ type: "view", visit, path: "/", ref: "linkedin", referrer: "www.linkedin.com" })).toEqual({
      severity: "INFO",
      message: "visit view ref=linkedin",
      event: "view",
      visit,
      path: "/",
      ref: "linkedin",
      referrer: "www.linkedin.com",
    });
  });

  it("accepts a click and drops unknown fields", () => {
    const line = visitLine({ type: "click", visit, path: "/", target: "github.com", section: "contact", ip: "1.2.3.4" });
    expect(line).toMatchObject({ event: "click", target: "github.com", section: "contact" });
    expect(line).not.toHaveProperty("ip");
  });

  it("tags a click with the visit's ref", () => {
    expect(visitLine({ type: "click", visit, path: "/", target: "github.com", ref: "affirm" })).toMatchObject({
      message: "visit click github.com ref=affirm",
      ref: "affirm",
    });
  });

  it("rejects malformed events", () => {
    expect(visitLine(null)).toBeNull();
    expect(visitLine({ type: "view", visit: "short", path: "/" })).toBeNull();
    expect(visitLine({ type: "view", visit, path: "/?q=secret" })).toBeNull();
    expect(visitLine({ type: "click", visit, path: "/" })).toBeNull();
    expect(visitLine({ type: "other", visit, path: "/" })).toBeNull();
  });

  it("ignores a bad optional field instead of storing it", () => {
    expect(visitLine({ type: "view", visit, path: "/", ref: "Bad Ref!" })).not.toHaveProperty("ref");
  });
});
