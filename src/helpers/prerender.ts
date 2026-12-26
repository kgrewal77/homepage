// Plain, styled HTML of the homepage text, written into #root at build time
// for crawlers that don't run JavaScript. React replaces it on start.
import type enCommon from "../content/en/common.json";
import type enHome from "../content/en/home.json";
import { escapeHtml as e } from "./html.ts";
import { DEFAULT_PASS_REF, withRefParam } from "./ref.ts";

type Common = typeof enCommon;
type Home = typeof enHome;

const link = (href: string, text: string) => {
  const external = /^https?:/.test(href);
  return `<a class="text-accent underline underline-offset-4" href="${e(href)}"${
    external ? ' rel="noopener"' : ""
  }>${e(text)}</a>`;
};

export function prerenderHome(common: Common, home: Home): string {
  const h = home;
  const section = (id: string, heading: string, body: string) =>
    `<section id="${id}" class="mt-12"><h2 class="font-serif text-2xl">${e(heading)}</h2>${body}</section>`;

  return `<main class="mx-auto max-w-3xl px-6 py-12 font-sans text-text">
<p class="text-sm text-muted">${e(h.hero.eyebrow)}</p>
<h1 class="font-serif text-5xl">${e(common.siteTitle)}</h1>
<p class="mt-4 text-lg">${e(h.hero.tagline)}</p>
<p class="mt-2 text-muted">${e(h.hero.availability)}</p>
${section(
  "about",
  h.about.heading,
  h.about.paragraphs.map((p) => `<p class="mt-3">${e(p)}</p>`).join(""),
)}
${section(
  "projects",
  h.projects.heading,
  h.projects.items
    .map(
      (p) =>
        `<article class="mt-4"><h3 class="text-lg font-semibold">${e(p.name)}</h3><p>${e(p.description)}</p>${
          p.url ? `<p>${link(p.passRef ? withRefParam(p.url, DEFAULT_PASS_REF) : p.url, p.linkLabel)}</p>` : p.status ? `<p class="text-muted">${e(p.status)}</p>` : ""
        }</article>`,
    )
    .join(""),
)}
${section(
  "experience",
  h.experience.heading,
  h.experience.items
    .map(
      (x) =>
        `<article class="mt-4"><h3 class="text-lg font-semibold">${e(x.role)}, ${e(x.company)}</h3><p class="text-muted">${e(x.dates)}</p><p>${e(x.summary)}</p><ul class="list-disc pl-5">${x.points
          .map((pt) => `<li>${e(pt)}</li>`)
          .join("")}</ul></article>`,
    )
    .join(""),
)}
${section(
  "skills",
  h.skills.heading,
  h.skills.groups
    .map((g) => `<p class="mt-2"><strong>${e(g.name)}:</strong> ${g.items.map(e).join(", ")}</p>`)
    .join(""),
)}
${section(
  "education",
  h.education.heading,
  `<p>${e(h.education.school)}, ${e(h.education.degree)}, ${e(h.education.dates)}</p>`,
)}
${section(
  "contact",
  h.contact.heading,
  `<p>${e(h.contact.body)}</p><ul>${h.contact.links
    .map((l) => `<li>${e(l.label)}: ${link(l.url, l.value)}</li>`)
    .join("")}</ul>`,
)}
</main>`;
}
