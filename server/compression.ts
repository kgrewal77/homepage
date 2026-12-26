import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";

export const COMPRESSIBLE = new Set([".html", ".js", ".css", ".svg", ".xml", ".json", ".txt"]);
const MIN_BYTES = 1024;

function* walk(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else yield path;
  }
}

// Writes .br and .gz copies of every text file of 1 KB or more, keeping a
// copy only when it's smaller. Runs once at build time.
export function precompress(dist: string): number {
  let written = 0;
  for (const path of walk(dist)) {
    if (!COMPRESSIBLE.has(extname(path))) continue;
    const data = readFileSync(path);
    if (data.length < MIN_BYTES) continue;
    const br = brotliCompressSync(data, {
      params: {
        [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
        [constants.BROTLI_PARAM_SIZE_HINT]: data.length,
      },
    });
    if (br.length < data.length) {
      writeFileSync(`${path}.br`, br);
      written++;
    }
    const gz = gzipSync(data, { level: 9 });
    if (gz.length < data.length) {
      writeFileSync(`${path}.gz`, gz);
      written++;
    }
  }
  return written;
}

// Parses Accept-Encoding and returns the encodings to try, best first.
export function acceptedEncodings(header: string | undefined): Array<"br" | "gzip"> {
  if (!header) return [];
  const q = new Map<string, number>();
  for (const part of header.split(",")) {
    const [name, ...params] = part.trim().toLowerCase().split(";");
    if (!name) continue;
    let weight = 1;
    for (const p of params) {
      const [k, v] = p.trim().split("=");
      if (k === "q") weight = Number(v);
    }
    q.set(name, Number.isFinite(weight) ? weight : 0);
  }
  const star = q.get("*");
  const ok = (name: string) => {
    const w = q.has(name) ? q.get(name)! : star;
    return w !== undefined && w > 0;
  };
  return (["br", "gzip"] as const).filter(ok);
}
