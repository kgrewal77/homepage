import { BodyTooLargeError, clientIp, hourlyLimit, readBody, send, type Middleware } from "./http.ts";

const MAX_BODY = 8 * 1024;
const KINDS = new Set(["error", "rejection", "render"]);

const str = (v: unknown, max: number): string | undefined =>
  typeof v === "string" ? v.slice(0, max) : undefined;

// POST /api/log: browser error reports, written to stdout (Cloud Logging).
// Stores no IP and no cookies.
export function clientLog(): Middleware {
  const allow = hourlyLimit(30);
  return (req, res, next) => {
    if (req.url?.split("?")[0] !== "/api/log") return next();
    if (req.method !== "POST") return send(res, 405, { code: "method", error: "POST only" });
    if (!allow(clientIp(req))) return send(res, 429, { code: "rate", error: "Too many reports" });

    readBody(req, MAX_BODY)
      .then((text) => {
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(text) as Record<string, unknown>;
        } catch {
          return send(res, 400, { code: "json", error: "Invalid JSON" });
        }
        const kind = str(data.kind, 20);
        const message = str(data.message, 500);
        if (!kind || !KINDS.has(kind) || !message) {
          return send(res, 400, { code: "fields", error: "Missing fields" });
        }
        const entry = {
          severity: "ERROR",
          message: `client ${kind}: ${message}`,
          path: str(data.path, 200)?.split("?")[0],
          stack: str(data.stack, 4000),
          componentStack: str(data.componentStack, 4000),
        };
        process.stdout.write(`${JSON.stringify(entry)}\n`);
        res.statusCode = 204;
        res.end();
      })
      .catch((err: unknown) => {
        if (err instanceof BodyTooLargeError) send(res, 413, { code: "size", error: "Body too large" });
        else send(res, 400, { code: "read", error: "Could not read body" });
      });
  };
}
