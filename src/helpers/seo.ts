// Builds each generated page's <head> tags at build time.
import { escapeHtml as e, jsonForScript, summarise } from "./html.ts";
import { pathFor, type Page } from "./routes.ts";
import { AUTHOR, DEFAULT_LANG, SITE_URL, THEME_COLOR } from "./site.ts";

export interface SeoInput {
  page: Page;
  lang: string;
  langs: readonly string[];
  title: string;
  description: string;
  slugs: Record<Page, string>;
  sameAs: string[];
  jobTitle: string;
}

const OG_LOCALE: Record<string, string> = { en: "en_CA", fr: "fr_CA", de: "de_DE" };
const ogLocale = (lang: string) => OG_LOCALE[lang] ?? lang;

export const urlFor = (page: Page, lang: string, slugs: Record<Page, string>) =>
  `${SITE_URL}${pathFor(page, lang, slugs)}`;

export function seoHead(input: SeoInput): string {
  const { page, lang, langs, slugs } = input;
  const url = urlFor(page, lang, slugs);
  const description = summarise(input.description, 160);
  const image = `${SITE_URL}/og-image.jpg`;
  const tags = [
    `<title>${e(input.title)}</title>`,
    `<meta name="description" content="${e(description)}">`,
    `<meta name="author" content="${e(AUTHOR)}">`,
    `<meta name="theme-color" content="${THEME_COLOR.dark}">`,
    `<link rel="canonical" href="${e(url)}">`,
    ...langs.map(
      (l) => `<link rel="alternate" hreflang="${e(l)}" href="${e(urlFor(page, l, slugs))}">`,
    ),
    `<link rel="alternate" hreflang="x-default" href="${e(urlFor(page, DEFAULT_LANG, slugs))}">`,
    `<meta property="og:type" content="profile">`,
    `<meta property="og:site_name" content="${e(AUTHOR)}">`,
    `<meta property="og:title" content="${e(input.title)}">`,
    `<meta property="og:description" content="${e(description)}">`,
    `<meta property="og:url" content="${e(url)}">`,
    `<meta property="og:image" content="${e(image)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:locale" content="${e(ogLocale(lang))}">`,
    ...langs
      .filter((l) => l !== lang)
      .map((l) => `<meta property="og:locale:alternate" content="${e(ogLocale(l))}">`),
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${e(input.title)}">`,
    `<meta name="twitter:description" content="${e(description)}">`,
    `<meta name="twitter:image" content="${e(image)}">`,
    `<script type="application/ld+json">${jsonForScript({
      "@context": "https://schema.org",
      "@type": "Person",
      name: AUTHOR,
      jobTitle: input.jobTitle,
      url: SITE_URL,
      sameAs: input.sameAs,
    })}</script>`,
  ];
  return tags.join("\n    ");
}

export function sitemapXml(
  pages: readonly Page[],
  langs: readonly string[],
  slugs: (lang: string) => Record<Page, string>,
): string {
  const urls = pages.flatMap((page) =>
    langs.map((lang) => {
      const alternates = langs
        .map(
          (l) =>
            `    <xhtml:link rel="alternate" hreflang="${e(l)}" href="${e(urlFor(page, l, slugs(l)))}"/>`,
        )
        .join("\n");
      return `  <url>\n    <loc>${e(urlFor(page, lang, slugs(lang)))}</loc>\n${alternates}\n  </url>`;
    }),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
}
