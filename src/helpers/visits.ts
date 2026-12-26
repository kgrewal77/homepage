// First-party visit counts, no third-party service and no cookies.
// Sends one "view" per page load (with the ?ref= tag and the referring host)
// and one "click" per outbound or email link, to POST /api/visit. A random
// id kept only in memory ties one visit's events together. The ?ref= tag is
// then removed from the address so it isn't copied or bookmarked.

import { cleanRef, DEFAULT_PASS_REF, REF_PARAM, withRefParam } from "./ref.ts";

export { cleanRef, withRefParam };

export interface ViewEvent {
  type: "view";
  visit: string;
  path: string;
  ref?: string;
  referrer?: string;
}

export interface ClickEvent {
  type: "click";
  visit: string;
  path: string;
  target: string;
  section?: string;
  ref?: string;
}

export type VisitEvent = ViewEvent | ClickEvent;

// The referring site's host, or undefined for direct visits and this site.
export function referrerHost(referrer: string, ownHost: string): string | undefined {
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    return host && host !== ownHost ? host.slice(0, 100) : undefined;
  } catch {
    return undefined;
  }
}

// What a click is recorded as: "email" for mailto links, the host for links
// to other sites, nothing for links within this site.
export function clickTarget(href: string, ownHost: string): string | undefined {
  if (/^mailto:/i.test(href)) return "email";
  try {
    const url = new URL(href);
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    const host = url.hostname.toLowerCase();
    return host === ownHost ? undefined : host.slice(0, 100);
  } catch {
    return undefined;
  }
}

// The address without the ?ref= tag, keeping any other query and the hash.
export function withoutRef(href: string): string {
  const url = new URL(href);
  url.searchParams.delete(REF_PARAM);
  return `${url.pathname}${url.search}${url.hash}`;
}

// The ?ref= tag this page was opened with, read once and remembered, so it
// can still be passed on after it's removed from the address.
let landingRef: string | null | undefined;
export function getLandingRef(): string | undefined {
  if (landingRef === undefined) {
    landingRef =
      typeof location === "undefined"
        ? null
        : (cleanRef(new URLSearchParams(location.search).get(REF_PARAM)) ?? null);
  }
  return landingRef ?? undefined;
}

// The link to use for a project that passes the tag on: the visitor's own
// ?ref= tag, or "portfolio" when they arrived without one.
export const passRefLink = (href: string): string =>
  withRefParam(href, getLandingRef() ?? DEFAULT_PASS_REF);

const randomId = (): string => {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
};

function send(event: VisitEvent): void {
  const body = JSON.stringify(event);
  try {
    if (navigator.sendBeacon?.("/api/visit", new Blob([body], { type: "application/json" }))) return;
  } catch {
    /* fall through to fetch */
  }
  void fetch("/api/visit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

let started = false;

export function startVisits(): void {
  if (started) return;
  started = true;
  getLandingRef(); // remember the tag before it's removed from the address
  // Respect browsers that ask not to be tracked.
  if (navigator.globalPrivacyControl || navigator.doNotTrack === "1") {
    history.replaceState(history.state, "", withoutRef(location.href));
    return;
  }

  const visit = randomId();
  const ownHost = location.hostname.toLowerCase();
  const ref = getLandingRef();
  const view: ViewEvent = { type: "view", visit, path: location.pathname };
  if (ref) view.ref = ref;
  const referrer = referrerHost(document.referrer, ownHost);
  if (referrer) view.referrer = referrer;
  send(view);
  if (ref) history.replaceState(history.state, "", withoutRef(location.href));

  document.addEventListener(
    "click",
    (ev) => {
      const link = (ev.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      const target = clickTarget(link.href, ownHost);
      if (!target) return;
      const click: ClickEvent = { type: "click", visit, path: location.pathname, target };
      const section = link.closest("section[id]")?.id;
      if (section) click.section = section.slice(0, 40);
      if (ref) click.ref = ref;
      send(click);
    },
    { capture: true },
  );
}

declare global {
  interface Navigator {
    globalPrivacyControl?: boolean;
  }
}
