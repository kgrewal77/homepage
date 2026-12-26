import { DESKTOP_QUERY, TABLET_QUERY } from "./breakpoints.ts";

export type ScreenSize = "mobile" | "tablet" | "desktop";

export const SCREEN_QUERIES = [TABLET_QUERY, DESKTOP_QUERY] as const;

export function getScreenSize(): ScreenSize {
  if (typeof window === "undefined" || !window.matchMedia) return "desktop";
  if (window.matchMedia(DESKTOP_QUERY).matches) return "desktop";
  if (window.matchMedia(TABLET_QUERY).matches) return "tablet";
  return "mobile";
}
