// Feature flags with no third-party service. Each flag resolves once per page
// load, first match wins: the address (?flags=name,-other, saved in
// localStorage until ?flags=reset), then VITE_FLAGS at build time, then DEFAULTS.
export const DEFAULTS: Record<string, boolean> = {};

export const STORAGE_KEY = "flags";

export function parseFlags(spec: string | null | undefined): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const raw of (spec ?? "").split(",")) {
    const item = raw.trim();
    if (!item || item === "reset") continue;
    if (item.startsWith("-")) out[item.slice(1)] = false;
    else out[item] = true;
  }
  return out;
}

export function resolveFlags(opts: {
  url: string | null;
  stored: string | null;
  build: string | undefined;
  defaults?: Record<string, boolean>;
}): { flags: Record<string, boolean>; store: string | null } {
  const reset = opts.url?.split(",").some((s) => s.trim() === "reset") ?? false;
  const stored = reset ? {} : parseFlags(opts.stored);
  const fromUrl = parseFlags(opts.url);
  const local = { ...stored, ...fromUrl };
  const flags = { ...(opts.defaults ?? DEFAULTS), ...parseFlags(opts.build), ...local };
  const entries = Object.entries(local);
  const store = entries.length
    ? entries.map(([k, v]) => (v ? k : `-${k}`)).join(",")
    : null;
  return { flags, store };
}

let resolved: Record<string, boolean> | null = null;

export function flag(name: string): boolean {
  if (!resolved) {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(STORAGE_KEY);
    } catch {
      /* storage blocked */
    }
    const url = new URLSearchParams(location.search).get("flags");
    const { flags, store } = resolveFlags({ url, stored, build: import.meta.env.VITE_FLAGS });
    try {
      if (store) localStorage.setItem(STORAGE_KEY, store);
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* storage blocked */
    }
    resolved = flags;
  }
  return resolved[name] ?? false;
}
