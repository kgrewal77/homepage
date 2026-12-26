// All visible text comes from src/content/<lang>/<namespace>.json.
// English is imported statically and defines the types; other languages are
// merged over it, so a missing key falls back to English.
import enCommon from "../content/en/common.json";
import enHome from "../content/en/home.json";
import { mergeContent } from "./merge.ts";
import { DEFAULT_LANG } from "./site.ts";

export type Common = typeof enCommon;
export type Home = typeof enHome;
export interface Content {
  common: Common;
  home: Home;
}

export const EN: Content = { common: enCommon, home: enHome };

const files = import.meta.glob("../content/*/*.json", { eager: true, import: "default" });

export const LANGS: string[] = [
  ...new Set(Object.keys(files).map((p) => p.split("/")[2])),
].sort((a, b) => (a === DEFAULT_LANG ? -1 : b === DEFAULT_LANG ? 1 : a.localeCompare(b)));

export function contentFor(lang: string): Content {
  if (lang === DEFAULT_LANG) return EN;
  const get = (ns: string) => files[`../content/${lang}/${ns}.json`];
  return {
    common: mergeContent(EN.common, get("common")),
    home: mergeContent(EN.home, get("home")),
  };
}

// Language choice, once per page load: URL prefix, then the browser's
// languages (exact tag, then base language), then the default.
export function pickLang(pathname: string, browser: readonly string[]): string {
  const prefix = pathname.split("/")[1];
  if (prefix && LANGS.includes(prefix)) return prefix;
  for (const tag of browser) {
    const lower = tag.toLowerCase();
    if (LANGS.includes(lower)) return lower;
    const base = lower.split("-")[0];
    if (LANGS.includes(base)) return base;
  }
  return DEFAULT_LANG;
}
