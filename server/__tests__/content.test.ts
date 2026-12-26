import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shapeDiff } from "../../src/helpers/merge.ts";

const root = new URL("../../src/content/", import.meta.url);
const read = (lang: string, file: string) =>
  JSON.parse(readFileSync(new URL(`${lang}/${file}`, root), "utf8")) as unknown;

describe("content", () => {
  const langs = readdirSync(root).filter((l) => l !== "en");
  const files = readdirSync(new URL("en/", root));

  it("has English as the reference", () => {
    expect(files).toContain("common.json");
    expect(files).toContain("home.json");
  });

  for (const lang of langs) {
    for (const file of readdirSync(new URL(`${lang}/`, root))) {
      it(`${lang}/${file} has the same shape as English`, () => {
        expect(files).toContain(file);
        expect(shapeDiff(read("en", file), read(lang, file))).toEqual([]);
      });
    }
  }
});
