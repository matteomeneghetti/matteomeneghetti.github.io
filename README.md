# meneghetti.dev

Personal site of Matteo Meneghetti: landing page, CV, projects and technical notes.
Built with [Astro](https://astro.build) and deployed to GitHub Pages.

## Content

| What | Where | URL |
| --- | --- | --- |
| CV | [`resume.json`](resume.json) ([JSON Resume](https://jsonresume.org/schema) format) | `/cv` |
| Projects | `src/content/projects/*.md(x)` | `/projects` |
| Notes | `src/content/notes/*.md(x)` | `/notes`, `/rss.xml` |

`resume.json` is the single source of truth for the CV. The landing page also pulls
the headline, summary, current role and profile links from it.

Entries with `draft: true` in their frontmatter show up in `npm run dev` but are left
out of production builds. The frontmatter schemas live in
[`src/content.config.ts`](src/content.config.ts).

To get a PDF of the CV, use the **Save as PDF** button on `/cv` (or just print the page).
A dedicated print stylesheet lays it out for A4.

## Develop

Requires Node ≥ 22.23.

```sh
npm install
npm run dev       # http://localhost:4321, drafts visible
npm run build     # type-check + static build -> dist/
npm run preview   # serve dist/ locally
```

## Deploy

Every push to `master` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml),
which builds the site and publishes `dist/` to GitHub Pages. The custom domain comes from
[`public/CNAME`](public/CNAME).

## Credits

- UI icons: [Lucide](https://lucide.dev) (ISC)
- Brand logos: [Font Awesome Free](https://fontawesome.com) brands (CC BY 4.0)
- Fonts: [Inter](https://rsms.me/inter/) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (OFL), self-hosted via Fontsource
