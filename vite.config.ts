import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import enCommon from "./src/content/en/common.json" with { type: "json" };
import enHome from "./src/content/en/home.json" with { type: "json" };
import { noscriptHead } from "./src/helpers/noscript.ts";
import { prerenderHome } from "./src/helpers/prerender.ts";
import { PAGES, pathFor, type Page } from "./src/helpers/routes.ts";
import { seoHead, sitemapXml } from "./src/helpers/seo.ts";
import { DEFAULT_LANG } from "./src/helpers/site.ts";
import { clientLog } from "./server/clientLog.ts";
import { visitLog } from "./server/visitLog.ts";
import { precompress } from "./server/compression.ts";
import { inlineScriptHashes, securityHeaders } from "./server/securityHeaders.ts";

// One language today. To add one, add src/content/<lang>/ and list it here;
// the app finds it on its own (import.meta.glob).
const LANGS = [DEFAULT_LANG];
const slugs = (): Record<Page, string> => enCommon.routes;
const PRELOAD_FONTS = ["fraunces-latin-400-normal", "inter-latin-400-normal"];

function renderPage(html: string, page: Page, lang: string): string {
  const head = seoHead({
    page,
    lang,
    langs: LANGS,
    title: enCommon.meta.title,
    description: enCommon.meta.description,
    slugs: slugs(),
    sameAs: enHome.contact.links.filter((l) => l.url.startsWith("https://")).map((l) => l.url),
    jobTitle: "Senior Software Engineer",
  });
  return html
    .replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
    .replace("<!--seo-head-->", head)
    .replace("<!--noscript-->", noscriptHead())
    .replace("<!--prerender-->", prerenderHome(enCommon, enHome));
}

// Per-page HTML, font preloads, sitemap, CSP hashes and pre-compression.
function sitePlugin(): Plugin {
  let isBuild = false;
  let outDir = "dist";
  let template = "";
  return {
    name: "site",
    configResolved(config) {
      isBuild = config.command === "build";
      outDir = config.build.outDir;
    },
    transformIndexHtml: {
      order: "post",
      handler(html, ctx) {
        if (ctx.bundle) {
          const fonts = Object.keys(ctx.bundle).filter((f) =>
            PRELOAD_FONTS.some((name) => f.includes(name) && f.endsWith(".woff2")),
          );
          const preloads = fonts
            .map((f) => `<link rel="preload" href="/${f}" as="font" type="font/woff2" crossorigin>`)
            .join("\n    ");
          html = html.replace("<!--seo-head-->", `${preloads}\n    <!--seo-head-->`);
        }
        template = html;
        return renderPage(html, "home", DEFAULT_LANG);
      },
    },
    closeBundle() {
      // The dev server also calls closeBundle when it stops; only act on builds.
      if (!isBuild || !template) return;
      const hashes = new Set<string>();
      for (const lang of LANGS) {
        for (const page of PAGES) {
          const html = renderPage(template, page, lang);
          const path = join(outDir, pathFor(page, lang, slugs()), "index.html");
          mkdirSync(dirname(path), { recursive: true });
          writeFileSync(path, html);
          inlineScriptHashes(html).forEach((h) => hashes.add(h));
        }
      }
      writeFileSync(join(outDir, "sitemap.xml"), sitemapXml(PAGES, LANGS, slugs));
      writeFileSync(join(outDir, "csp.json"), JSON.stringify([...hashes]));
      precompress(outDir);
    },
  };
}

// The real API on the dev and preview servers, plus production headers on preview.
function apiPlugin(): Plugin {
  return {
    name: "api",
    configureServer: (s) => {
      s.middlewares.use(clientLog());
      s.middlewares.use(visitLog());
    },
    configurePreviewServer: (s) => {
      const cspFile = join(s.config.build.outDir, "csp.json");
      const hashes: string[] = existsSync(cspFile) ? JSON.parse(readFileSync(cspFile, "utf8")) : [];
      const headers = securityHeaders(hashes);
      s.middlewares.use((_req, res, next) => {
        for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
        next();
      });
      s.middlewares.use(clientLog());
      s.middlewares.use(visitLog());
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), sitePlugin(), apiPlugin()],
  build: { assetsInlineLimit: 0 },
});
