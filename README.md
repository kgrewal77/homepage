# kabirgrewal.dev

Portfolio and job-search homepage for Kabir Grewal. Built to
[`docs/architecture-playbook.md`](docs/architecture-playbook.md): React 19,
TypeScript, Vite, Tailwind v4, a plain Node server, build-time SEO, a strict
content security policy and an automated accessibility scan.

## Run it

```sh
npm ci          # first time, and after pulling dependency changes
npm run dev     # http://localhost:5173
```

Before every commit: `npm run lint && npm test && npm run build && npm run a11y`
(the scan needs `npx playwright install chromium` once).

`npm start` serves the built `dist/` with the production server on port 8080.

## Edit the content

All the words on the page are in `src/content/en/`:

- `common.json`: site title, page title and description (search results and
  link previews), navigation labels
- `home.json`: hero, about, projects, experience, skills, education, contact

Add a project by adding an entry to `home.projects.items`. Leave `url` empty
and set `status` (for example "In progress") for one with no public link yet.

## Visit tracking

Share links tagged with `?ref=<label>` (for example `?ref=linkedin`) to see
where visits come from. Page views and link clicks are logged without cookies;
see "Visits and link clicks" in [`docs/deploy.md`](docs/deploy.md) to read them.

## Deploy

See [`docs/deploy.md`](docs/deploy.md). The link-preview image is
`public/og-image.jpg` (1200×630).
