import { describe, expect, it } from "vitest";
import { cleanRef, clickTarget, referrerHost, withoutRef, withRefParam } from "../visits.ts";

describe("visits", () => {
  it("cleans the ref tag", () => {
    expect(cleanRef(" LinkedIn ")).toBe("linkedin");
    expect(cleanRef("job<script>")).toBe("jobscript");
    expect(cleanRef("a".repeat(60))).toHaveLength(40);
    expect(cleanRef("")).toBeUndefined();
    expect(cleanRef(null)).toBeUndefined();
  });

  it("records the referring host only for other sites", () => {
    expect(referrerHost("https://www.linkedin.com/feed/?x=1", "kabirgrewal.dev")).toBe("www.linkedin.com");
    expect(referrerHost("https://kabirgrewal.dev/", "kabirgrewal.dev")).toBeUndefined();
    expect(referrerHost("", "kabirgrewal.dev")).toBeUndefined();
  });

  it("names a click by its target", () => {
    expect(clickTarget("mailto:me@example.com", "kabirgrewal.dev")).toBe("email");
    expect(clickTarget("https://github.com/kgrewal77", "kabirgrewal.dev")).toBe("github.com");
    expect(clickTarget("https://kabirgrewal.dev/#contact", "kabirgrewal.dev")).toBeUndefined();
    expect(clickTarget("javascript:void(0)", "kabirgrewal.dev")).toBeUndefined();
  });

  it("removes only the ref tag from the address", () => {
    expect(withoutRef("https://kabirgrewal.dev/?ref=li&flags=x#projects")).toBe("/?flags=x#projects");
    expect(withoutRef("https://kabirgrewal.dev/?ref=li")).toBe("/");
  });

  it("adds or replaces the ref tag on a link", () => {
    expect(withRefParam("https://beethoven.storygrapher.app/", "portfolio")).toBe(
      "https://beethoven.storygrapher.app/?ref=portfolio",
    );
    expect(withRefParam("https://example.com/a?ref=old&x=1", "new")).toBe("https://example.com/a?ref=new&x=1");
  });
});
