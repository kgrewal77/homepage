// Site-wide constants, shared by the app and the build (no DOM).
export const SITE_URL = "https://kabirgrewal.dev";
export const AUTHOR = "Kabir Grewal";
export const DEFAULT_LANG = "en";
export const THEME_COLOR = { dark: "#0e1116", light: "#f7f5f0" } as const;
export const MODE_STORAGE_KEY = "mode";
export type Mode = keyof typeof THEME_COLOR;
