import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { clientLog } from "./clientLog.ts";
import { visitLog } from "./visitLog.ts";
import { acceptedEncodings, COMPRESSIBLE } from "./compression.ts";
import type { Middleware } from "./http.ts";
import { securityHeaders } from "./securityHeaders.ts";

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const PORT = Number(process.env.PORT ?? 8080);

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".xml": "application/xml; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".avif": "image/avif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

const cspHashes: string[] = (() => {
  try {
    return JSON.parse(readFileSync(join(DIST, "csp.json"), "utf8")) as string[];
  } catch {
    return [];
  }
})();
const HEADERS = securityHeaders(cspHashes);

function resolveFile(urlPath: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const path = normalize(join(DIST, decoded));
  if (path !== DIST && !path.startsWith(DIST + sep)) return null;
  if (existsSync(path) && statSync(path).isDirectory()) {
    const index = join(path, "index.html");
    return existsSync(index) ? index : null;
  }
  return existsSync(path) ? path : null;
}

function serveStatic(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET, HEAD");
    return res.end();
  }
  const urlPath = (req.url ?? "/").split("?")[0];
  let file = resolveFile(urlPath);
  let status = 200;
  if (!file) {
    file = join(DIST, "index.html");
    status = 404;
  }
  const ext = extname(file);
  res.setHeader("Content-Type", TYPES[ext] ?? "application/octet-stream");
  res.setHeader(
    "Cache-Control",
    urlPath.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "public, max-age=300",
  );

  let body = file;
  if (COMPRESSIBLE.has(ext)) {
    res.setHeader("Vary", "Accept-Encoding");
    for (const enc of acceptedEncodings(req.headers["accept-encoding"])) {
      const candidate = `${file}.${enc === "br" ? "br" : "gz"}`;
      if (existsSync(candidate)) {
        body = candidate;
        res.setHeader("Content-Encoding", enc);
        break;
      }
    }
  }
  const data = readFileSync(body);
  res.statusCode = status;
  res.setHeader("Content-Length", data.length);
  res.end(req.method === "HEAD" ? undefined : data);
}

const middlewares: Middleware[] = [clientLog(), visitLog()];

const server = createServer((req, res) => {
  for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v);
  let i = 0;
  const next = () => {
    const mw = middlewares[i++];
    if (mw) mw(req, res, next);
    else serveStatic(req, res);
  };
  try {
    next();
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.statusCode = 500;
    res.end();
  }
});

server.listen(PORT, () => console.log(`Listening on :${PORT}`));
process.on("SIGTERM", () => server.close());
