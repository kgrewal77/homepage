import { useCallback, useEffect, useState } from "react";
import { MODE_STORAGE_KEY, THEME_COLOR, type Mode } from "../helpers/site.ts";

// The pre-paint script in index.html sets <html data-mode> before first
// paint; read the starting value back from there, not from storage.
const initial = (): Mode =>
  document.documentElement.dataset.mode === "light" ? "light" : "dark";

export function useMode(): [Mode, () => void] {
  const [mode, setMode] = useState<Mode>(initial);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.mode = mode;
    document
      .querySelector('meta[name="color-scheme"]')
      ?.setAttribute("content", mode === "dark" ? "dark" : "only light");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[mode]);
  }, [mode]);

  const toggle = useCallback(() => {
    setMode((m) => {
      const next = m === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(MODE_STORAGE_KEY, next);
      } catch {
        /* storage blocked */
      }
      return next;
    });
  }, []);

  return [mode, toggle];
}
