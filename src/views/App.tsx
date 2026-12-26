import type { ReactNode } from "react";
import type { Content } from "../helpers/content.ts";
import { format } from "../helpers/html.ts";
import { passRefLink } from "../helpers/visits.ts";
import { useMode } from "../hooks/useMode.ts";
import ModeToggle from "./ModeToggle.tsx";

interface Props {
  content: Content;
}

const YEAR = new Date().getFullYear();

const SECTIONS = ["about", "projects", "experience", "skills", "contact"] as const;

function Section({ id, heading, children }: { id: string; heading: string; children: ReactNode }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-24 border-t border-line py-14 lg:grid lg:grid-cols-[11rem_1fr] lg:gap-10"
    >
      <h2
        id={`${id}-heading`}
        className="mb-6 font-serif text-2xl text-text lg:sticky lg:top-24 lg:mb-0 lg:self-start lg:text-xl"
      >
        {heading}
      </h2>
      <div>{children}</div>
    </section>
  );
}

function ExternalLink({
  href,
  children,
  newTab,
  className,
}: {
  href: string;
  children: ReactNode;
  newTab: string;
  className?: string;
}) {
  const external = /^https?:/.test(href);
  return (
    <a
      href={href}
      className={className}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {children}
      {external && <span className="sr-only"> {newTab}</span>}
    </a>
  );
}

export default function App({ content }: Props) {
  const { common, home } = content;
  const [mode, toggleMode] = useMode();

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-panel focus:px-4 focus:py-2"
      >
        {common.skipLink}
      </a>

      <header className="sticky top-0 z-40 border-b border-line/60 bg-ink/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-3">
          <a href="#top" className="font-serif text-lg tracking-tight">
            {common.siteTitle}
          </a>
          <div className="flex items-center gap-2">
            <nav aria-label={common.nav.label} className="hidden md:block">
              <ul className="flex gap-1 text-sm text-muted">
                {SECTIONS.map((s) => (
                  <li key={s}>
                    <a href={`#${s}`} className="rounded-full px-3 py-1.5 transition-colors hover:text-text">
                      {common.nav[s]}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <ModeToggle mode={mode} onToggle={toggleMode} labels={common.mode} />
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-6">
        <div id="top" className="py-20 md:py-28">
          <p className="text-sm font-medium tracking-wide text-accent uppercase">{home.hero.eyebrow}</p>
          <h1 className="mt-4 font-serif text-5xl leading-[1.05] tracking-tight md:text-7xl">
            {home.hero.name}
          </h1>
          <p className="mt-6 max-w-2xl text-xl leading-relaxed text-text md:text-2xl">{home.hero.tagline}</p>
          <p className="mt-4 flex items-center gap-2 text-muted">
            <span aria-hidden="true" className="inline-block size-2 rounded-full bg-accent" />
            {home.hero.availability}
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href="#contact"
              className="rounded-full bg-accent px-6 py-3 font-medium text-ink transition-colors hover:bg-accent-strong"
            >
              {home.hero.ctaPrimary}
            </a>
            <a
              href="#projects"
              className="rounded-full border border-line px-6 py-3 font-medium transition-colors hover:border-accent"
            >
              {home.hero.ctaSecondary}
            </a>
          </div>
        </div>

        <Section id="about" heading={home.about.heading}>
          <div className="max-w-2xl space-y-4 text-lg leading-relaxed">
            {home.about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </Section>

        <Section id="projects" heading={home.projects.heading}>
          <p className="mb-6 text-muted">{home.projects.intro}</p>
          <ul className="grid gap-5 md:grid-cols-2">
            {home.projects.items.map((p) => (
              <li key={p.name} className="flex flex-col rounded-2xl border border-line bg-panel p-6">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold">{p.name}</h3>
                  {p.status && (
                    <span className="shrink-0 rounded-full border border-line px-2.5 py-0.5 text-xs text-muted">
                      {p.status}
                    </span>
                  )}
                </div>
                <p className="mt-3 flex-1 leading-relaxed text-muted">{p.description}</p>
                <ul className="mt-4 flex flex-wrap gap-2" aria-label={`${p.name} technologies`}>
                  {p.tags.map((t) => (
                    <li key={t} className="rounded-md bg-ink px-2 py-1 text-xs text-muted">
                      {t}
                    </li>
                  ))}
                </ul>
                {p.url && (
                  <ExternalLink
                    href={p.passRef ? passRefLink(p.url) : p.url}
                    newTab={common.externalLink}
                    className="mt-5 self-start font-medium text-accent underline-offset-4 hover:underline"
                  >
                    {p.linkLabel} <span aria-hidden="true">→</span>
                  </ExternalLink>
                )}
              </li>
            ))}
          </ul>
        </Section>

        <Section id="experience" heading={home.experience.heading}>
          <ol className="space-y-12">
            {home.experience.items.map((x) => (
              <li key={x.company}>
                <div className="flex flex-col gap-1 md:flex-row md:items-baseline md:justify-between">
                  <h3 className="text-lg font-semibold">
                    {x.role} <span className="font-normal text-muted">· {x.company}</span>
                  </h3>
                  <p className="text-sm text-muted md:shrink-0">{x.dates}</p>
                </div>
                <p className="mt-2 max-w-2xl leading-relaxed">{x.summary}</p>
                <ul className="mt-4 max-w-2xl space-y-2 text-muted">
                  {x.points.map((pt) => (
                    <li key={pt} className="flex gap-3 leading-relaxed">
                      <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
          <div className="mt-12 rounded-2xl border border-line p-6">
            <h3 className="text-sm font-medium tracking-wide text-accent uppercase">{home.education.heading}</h3>
            <p className="mt-2 text-lg font-semibold">{home.education.school}</p>
            <p className="text-muted">
              {home.education.degree} · {home.education.dates}
            </p>
          </div>
        </Section>

        <Section id="skills" heading={home.skills.heading}>
          <dl className="grid gap-6 md:grid-cols-2">
            {home.skills.groups.map((g) => (
              <div key={g.name}>
                <dt className="text-sm font-medium text-muted">{g.name}</dt>
                <dd className="mt-2">
                  <ul className="flex flex-wrap gap-2">
                    {g.items.map((s) => (
                      <li key={s} className="rounded-full border border-line px-3 py-1 text-sm">
                        {s}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="contact" heading={home.contact.heading}>
          <p className="max-w-2xl text-lg leading-relaxed">{home.contact.body}</p>
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {home.contact.links.map((l) => (
              <li key={l.label}>
                <ExternalLink
                  href={l.url}
                  newTab={common.externalLink}
                  className="group flex items-baseline justify-between gap-4 py-4"
                >
                  <span className="text-muted">{l.label}</span>
                  <span className="truncate font-medium group-hover:text-accent">
                    {l.value} <span aria-hidden="true">↗</span>
                  </span>
                </ExternalLink>
              </li>
            ))}
          </ul>
        </Section>
      </main>

      <footer className="mx-auto max-w-5xl px-6 py-10 text-sm text-muted">
        <p>{format(common.footer, { year: YEAR })}</p>
        <p className="mt-2">{common.privacy}</p>
      </footer>
    </>
  );
}
