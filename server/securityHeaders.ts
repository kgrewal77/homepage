import { createHash } from "node:crypto";

// Outside origins the site uses, by directive. Keep these to what's needed.
const ORIGINS = {
  script: [] as string[],
  img: [] as string[],
  media: [] as string[],
  frame: [] as string[],
  connect: [] as string[],
};

export function securityHeaders(scriptHashes: readonly string[] = []): Record<string, string> {
  const csp = [
    "default-src 'self'",
    ["script-src 'self' 'report-sample'", ...ORIGINS.script, ...scriptHashes.map((h) => `'${h}'`)].join(" "),
    "style-src 'self' 'unsafe-inline'",
    ["img-src 'self' data: blob:", ...ORIGINS.img].join(" "),
    "font-src 'self' data:",
    ["media-src 'self'", ...ORIGINS.media].join(" "),
    ["frame-src", ...(ORIGINS.frame.length ? ORIGINS.frame : ["'none'"])].join(" "),
    ["connect-src 'self'", ...ORIGINS.connect].join(" "),
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  return {
    "Content-Security-Policy": csp,
    "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy":
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()",
    "Cross-Origin-Opener-Policy": "same-origin",
  };
}

// sha256 hashes of every inline <script> in a page, as the browser computes
// them: after converting CRLF and lone CR to LF. <script src> and data blocks
// (type="application/ld+json") are skipped.
export function inlineScriptHashes(html: string): string[] {
  const hashes: string[] = [];
  const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi;
  for (const m of html.matchAll(re)) {
    const attrs = m[1] ?? "";
    if (/\ssrc\s*=/i.test(attrs)) continue;
    const type = /\stype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1]?.toLowerCase();
    if (type && type !== "module" && type !== "text/javascript" && type !== "application/javascript") continue;
    const body = m[2].replace(/\r\n?/g, "\n");
    if (!body) continue;
    hashes.push(`sha256-${createHash("sha256").update(body, "utf8").digest("base64")}`);
  }
  return [...new Set(hashes)];
}
