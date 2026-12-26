import { describe, expect, it } from "vitest";
import common from "../../content/en/common.json";
import home from "../../content/en/home.json";
import { prerenderHome } from "../prerender.ts";
import { pageFor, pathFor } from "../routes.ts";
import { seoHead, sitemapXml } from "../seo.ts";
import { SITE_URL } from "../site.ts";

const head = seoHead({
  page: "home",
  lang: "en",
  langs: ["en"],
  title: common.meta.title,
  description: common.meta.description,
  slugs: common.routes,
  sameAs: ["https://github.com/kgrewal77"],
  jobTitle: "Senior Software Engineer",
});

describe("seoHead", () => {
  it("has title, description, canonical and alternates", () => {
    expect(head).toContain(`<title>${common.meta.title}</title>`);
    expect(head).toContain(`<link rel="canonical" href="${SITE_URL}/">`);
    expect(head).toContain('hreflang="x-default"');
    expect(head).toContain('property="og:image" content="https://kabirgrewal.dev/og-image.jpg"');
  });

  it("keeps the description to about 160 characters", () => {
    const desc = /<meta name="description" content="([^"]*)">/.exec(head)?.[1] ?? "";
    expect(desc.length).toBeGreaterThan(50);
    expect(desc.length).toBeLessThanOrEqual(160);
  });

  it("writes valid JSON-LD", () => {
    const json = /<script type="application\/ld\+json">(.*)<\/script>/.exec(head)?.[1] ?? "{}";
    expect(JSON.parse(json)).toMatchObject({ "@type": "Person", name: "Kabir Grewal" });
  });
});

describe("sitemap", () => {
  it("lists the homepage with alternates", () => {
    const xml = sitemapXml(["home"], ["en"], () => common.routes);
    expect(xml).toContain(`<loc>${SITE_URL}/</loc>`);
    expect(xml).toContain('hreflang="en"');
  });
});

describe("routes", () => {
  it("maps the homepage both ways", () => {
    expect(pathFor("home", "en", common.routes)).toBe("/");
    expect(pathFor("home", "fr", common.routes)).toBe("/fr/");
    expect(pageFor("/", ["en"])).toBe("home");
    expect(pageFor("/nope/9", ["en"])).toBeNull();
  });
});

describe("prerender", () => {
  const html = prerenderHome(common, home);
  it("includes the key resume text and links", () => {
    expect(html).toContain("<h1");
    expect(html).toContain(home.hero.tagline.replace(/'/g, "&#39;"));
    for (const l of home.contact.links) expect(html).toContain(l.url);
    expect(html).toContain("https://beethoven.storygrapher.app/");
  });
});
