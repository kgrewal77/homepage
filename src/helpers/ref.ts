// The ?ref= tag: a short label for where a visitor came from. Pure code, so
// both the app and the build can use it.
export const REF_PARAM = "ref";
export const DEFAULT_PASS_REF = "portfolio";

// Lower-case, letters/digits/-/_ only, at most 40 characters.
export function cleanRef(raw: string | null | undefined): string | undefined {
  const ref = (raw ?? "").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
  return ref || undefined;
}

// Adds ?ref=<ref> to a link, replacing any ref it already has.
export function withRefParam(href: string, ref: string): string {
  const url = new URL(href);
  url.searchParams.set(REF_PARAM, ref);
  return url.toString();
}
