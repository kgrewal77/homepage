// Page <-> path, per language. Plain code so the build can use it.
// One page today (the homepage); add entries to PAGES as the site grows.
import { DEFAULT_LANG } from "./site.ts";

export const PAGES = ["home"] as const;
export type Page = (typeof PAGES)[number];

export function pathFor(page: Page, lang: string, slugs: Record<Page, string>): string {
  const prefix = lang === DEFAULT_LANG ? "" : `/${lang}`;
  const slug = slugs[page];
  const index = PAGES.indexOf(page);
  if (index === 0) return `${prefix}/`;
  return `${prefix}/${slug}/${index}`;
}

export function pageFor(pathname: string, langs: readonly string[]): Page | null {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length && langs.includes(parts[0])) parts.shift();
  if (parts.length === 0) return "home";
  const index = Number(parts[1]);
  return Number.isInteger(index) && index > 0 && index < PAGES.length ? PAGES[index] : null;
}
