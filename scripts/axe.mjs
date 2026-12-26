// Accessibility scan of the built site. Starts `vite preview` (with the
// production security headers) on a random port, opens every page in every
// mode at desktop and phone sizes with reduced motion on, and runs axe.
// Also fails on page errors and CSP violations. Run `npm run build` first.
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { preview } from "vite";

const PATHS = ["/"];
const MODES = ["dark", "light"];
const VIEWPORTS = {
  desktop: { width: 1280, height: 900 },
  phone: { width: 390, height: 844 },
};
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];

const server = await preview({ preview: { port: 0, strictPort: false, open: false }, logLevel: "error" });
const base = server.resolvedUrls?.local[0]?.replace(/\/$/, "");
if (!base) throw new Error("Preview server did not start");

const browser = await chromium.launch();
const violations = new Map();
const pageErrors = [];
let failed = false;

try {
  for (const [viewportName, viewport] of Object.entries(VIEWPORTS)) {
    for (const mode of MODES) {
      const context = await browser.newContext({ viewport, reducedMotion: "reduce" });
      await context.addInitScript((m) => {
        try {
          localStorage.setItem("mode", m);
        } catch {}
        if (window === window.top) {
          document.addEventListener("securitypolicyviolation", (e) => {
            console.error(
              `CSP violation: ${e.violatedDirective} blocked ${e.blockedURI} at ${e.sourceFile}:${e.lineNumber} ${e.sample}`,
            );
          });
        }
      }, mode);
      for (const path of PATHS) {
        const page = await context.newPage();
        const label = `${path} [${mode}, ${viewportName}]`;
        page.on("pageerror", (err) => pageErrors.push(`${label}: ${err.message}`));
        page.on("console", (msg) => {
          if (msg.type() === "error") pageErrors.push(`${label}: ${msg.text()}`);
        });
        await page.goto(base + path, { waitUntil: "networkidle" });
        await page.waitForFunction(() => !("loading" in document.documentElement.dataset));
        const result = await new AxeBuilder({ page }).withTags(TAGS).analyze();
        for (const v of result.violations) {
          const key = `${v.id}: ${v.help}`;
          const entry = violations.get(key) ?? { impact: v.impact, where: new Set(), nodes: new Set() };
          entry.where.add(label);
          v.nodes.slice(0, 3).forEach((n) => entry.nodes.add(n.target.join(" ")));
          violations.set(key, entry);
        }
        await page.close();
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}

for (const [key, v] of violations) {
  failed = true;
  console.error(`\n[${v.impact}] ${key}\n  in: ${[...v.where].join(", ")}\n  nodes: ${[...v.nodes].join(" | ")}`);
}
for (const err of pageErrors) {
  failed = true;
  console.error(`\nPage error: ${err}`);
}
console.log(failed ? "\nAccessibility scan failed." : "Accessibility scan passed.");
process.exit(failed ? 1 : 0);
