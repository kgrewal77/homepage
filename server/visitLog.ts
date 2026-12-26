import { BodyTooLargeError, clientIp, hourlyLimit, readBody, send, type Middleware } from "./http.ts";

const MAX_BODY = 2 * 1024;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|monitor|curl|wget|python|axios|node-fetch/i;

const text = (v: unknown, max: number, pattern: RegExp): string | undefined =>
  typeof v === "string" && v.length > 0 && v.length <= max && pattern.test(v) ? v : undefined;

const ID = /^[0-9a-f]{16}$/;
const REF = /^[a-z0-9_-]+$/;
const HOST = /^[a-z0-9.-]+$/;
const PATH = /^\/[^\s?#]*$/;
const SECTION = /^[a-z0-9_-]+$/i;

export interface VisitLine {
  severity: "INFO";
  message: string;
  event: "view" | "click";
  visit: string;
  path: string;
  ref?: string;
  referrer?: string;
  target?: string;
  section?: string;
}

// Validates one event from the browser. Returns the log line, or null if
// anything is missing or malformed. Unknown fields are dropped.
export function visitLine(data: unknown): VisitLine | null {
  if (typeof data !== "object" || data === null) return null;
  const d = data as Record<string, unknown>;
  const visit = text(d.visit, 16, ID);
  const path = text(d.path, 200, PATH);
  if (!visit || !path) return null;

  if (d.type === "view") {
    const ref = text(d.ref, 40, REF);
    const referrer = text(d.referrer, 100, HOST);
    return {
      severity: "INFO",
      message: `visit view${ref ? ` ref=${ref}` : ""}`,
      event: "view",
      visit,
      path,
      ...(ref && { ref }),
      ...(referrer && { referrer }),
    };
  }
  if (d.type === "click") {
    const target = text(d.target, 100, HOST);
    if (!target) return null;
    const section = text(d.section, 40, SECTION);
    const ref = text(d.ref, 40, REF);
    return {
      severity: "INFO",
      message: `visit click ${target}${ref ? ` ref=${ref}` : ""}`,
      event: "click",
      visit,
      path,
      target,
      ...(ref && { ref }),
      ...(section && { section }),
    };
  }
  return null;
}

// POST /api/visit: one INFO line per event to stdout (Cloud Logging).
// Stores no IP, no browser details and no cookies; skips obvious bots.
export function visitLog(): Middleware {
  const allow = hourlyLimit(120);
  return (req, res, next) => {
    if (req.url?.split("?")[0] !== "/api/visit") return next();
    if (req.method !== "POST") return send(res, 405, { code: "method", error: "POST only" });
    const done = () => {
      res.statusCode = 204;
      res.end();
    };
    if (BOT.test(req.headers["user-agent"] ?? "")) return done();
    if (!allow(clientIp(req))) return send(res, 429, { code: "rate", error: "Too many events" });

    readBody(req, MAX_BODY)
      .then((body) => {
        let line: VisitLine | null = null;
        try {
          line = visitLine(JSON.parse(body));
        } catch {
          /* invalid JSON */
        }
        if (!line) return send(res, 400, { code: "fields", error: "Invalid event" });
        process.stdout.write(`${JSON.stringify(line)}\n`);
        done();
      })
      .catch((err: unknown) => {
        if (err instanceof BodyTooLargeError) send(res, 413, { code: "size", error: "Body too large" });
        else send(res, 400, { code: "read", error: "Could not read body" });
      });
  };
}
