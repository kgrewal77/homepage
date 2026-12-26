// Browser error reporting with no third-party service. Reports are
// de-duplicated, capped at 5 per page load and sent to POST /api/log.
// Only the path is sent, never the query string.
const MAX_REPORTS = 5;
const seen = new Set<string>();

export interface ErrorReport {
  kind: "error" | "rejection" | "render";
  message: string;
  stack?: string;
  componentStack?: string;
}

export function reportError(report: ErrorReport): void {
  const key = `${report.kind}:${report.message}`;
  if (seen.has(key) || seen.size >= MAX_REPORTS) return;
  seen.add(key);
  const body = JSON.stringify({
    ...report,
    message: report.message.slice(0, 500),
    stack: report.stack?.slice(0, 4000),
    componentStack: report.componentStack?.slice(0, 4000),
    path: location.pathname,
  });
  try {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon?.("/api/log", blob)) return;
  } catch {
    /* fall through to fetch */
  }
  void fetch("/api/log", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

export function installErrorReporting(): void {
  window.addEventListener("error", (ev) => {
    reportError({ kind: "error", message: String(ev.message), stack: ev.error?.stack });
  });
  window.addEventListener("unhandledrejection", (ev) => {
    const reason = ev.reason as { message?: string; stack?: string } | undefined;
    reportError({ kind: "rejection", message: String(reason?.message ?? reason), stack: reason?.stack });
  });
}
