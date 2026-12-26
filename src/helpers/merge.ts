// Merge a translation over the English reference. A missing key falls back
// to English; an extra key or a type mismatch is ignored (a test reports it).
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export function mergeContent<T>(base: T, over: unknown): T {
  if (over === undefined || over === null) return base;
  if (Array.isArray(base)) {
    if (!Array.isArray(over)) return base;
    return base.map((item, i) => (i < over.length ? mergeContent(item, over[i]) : item)) as T;
  }
  if (isObject(base)) {
    if (!isObject(over)) return base;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(base)) {
      out[key] = mergeContent((base as Record<string, unknown>)[key], over[key]);
    }
    return out as T;
  }
  return typeof over === typeof base ? (over as T) : base;
}

// Lists every path where `other` differs in shape from `reference`.
export function shapeDiff(reference: unknown, other: unknown, path = ""): string[] {
  if (isObject(reference)) {
    if (!isObject(other)) return [`${path || "(root)"}: expected object`];
    const diffs: string[] = [];
    for (const key of Object.keys(other)) {
      if (!(key in reference)) diffs.push(`${path}${key}: extra key`);
      else diffs.push(...shapeDiff(reference[key], other[key], `${path}${key}.`));
    }
    return diffs;
  }
  if (Array.isArray(reference)) {
    if (!Array.isArray(other)) return [`${path}: expected array`];
    return other.flatMap((item, i) =>
      reference.length ? shapeDiff(reference[Math.min(i, reference.length - 1)], item, `${path}${i}.`) : [],
    );
  }
  return typeof reference === typeof other ? [] : [`${path}: expected ${typeof reference}`];
}
