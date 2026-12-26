import { useSyncExternalStore } from "react";
import { getScreenSize, SCREEN_QUERIES, type ScreenSize } from "../helpers/screenSize.ts";

function subscribe(onChange: () => void): () => void {
  const lists = SCREEN_QUERIES.map((q) => window.matchMedia(q));
  lists.forEach((l) => l.addEventListener("change", onChange));
  return () => lists.forEach((l) => l.removeEventListener("change", onChange));
}

export function useScreenSize(): ScreenSize {
  return useSyncExternalStore(subscribe, getScreenSize, () => "desktop");
}
