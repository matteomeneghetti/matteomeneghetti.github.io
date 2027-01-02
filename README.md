# meneghetti.dev

Personal site of Matteo Meneghetti: minimalist monochrome landing page, printable A4 CV, and draft-ready projects and notes.
Built with [Astro](https://astro.build) and deployed to GitHub Pages.

## Where to edit what

| Want to change… | Edit this file |
| --- | --- |
| Jobs, roles, skills, education, publications, email, socials | [`resume.json`](resume.json) ([JSON Resume](https://jsonresume.org/schema)) |
| Homepage bio, stack domains, avatar path, timezone/location | [`src/data/site.ts`](src/data/site.ts) |
| Light & dark monochrome palette, fonts, spacing | [`src/styles/global.css`](src/styles/global.css) |
| Long-form project write-ups & notes | `src/content/projects/*.md(x)` and `src/content/notes/*.md(x)` |

### Adding a hero portrait later

Drop a square photo into `public/` (for example `public/avatar.jpg`) and set `avatar: '/avatar.jpg'` in [`src/data/site.ts`](src/data/site.ts). It renders automatically as a grayscale `72×72` circle in place of the placeholder.

## Project layout

```text
resume.json                       # Single source of truth for CV & publication data
public/                           # favicon.svg, apple-touch-icon.png, og-image.png, CNAME
src/
  data/site.ts                    # Editable homepage copy, work cards, stack & avatar setting
  lib/
    resume.ts                     # resume.json formatting helpers
    content.ts                    # Markdown content collections (projects & notes)
  components/
    layout/                       # Header, Footer, ThemeToggle, Socials, Icon
    ui/                           # Tags, NoteList, ProjectCard
    cv/                           # Printable A4 /cv page & split timeline
  pages/                          # Astro routes (/, /cv, /projects, /notes, /rss.xml, /404)
  styles/global.css               # Monochrome light/dark tokens & typography
```

Entries with `draft: true` in their frontmatter show up in `npm run dev` on `/projects` and `/notes`
and are omitted from production builds. Frontmatter schemas live in [`src/content.config.ts`](src/content.config.ts).

To export a PDF of the CV, use **Save as PDF** on `/cv` (or print the page); a dedicated
print stylesheet lays it out for A4.

## Develop

Requires Node ≥ 22.23.

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # astro check + static build -> dist/
npm run preview   # serve dist/ locally
```

## Deploy

Every push to `master` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml),
which builds the site and publishes `dist/` to GitHub Pages. The custom domain comes from
[`public/CNAME`](public/CNAME).

## Credits

- Social & contact icons: [Tabler Icons](https://tabler.io/icons) and [Feather](https://feathericons.com) (MIT)
- Stack & UI icons: [Lucide](https://lucide.dev) (ISC)
- Fonts: [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) and [JetBrains Mono](https://www.jetbrains.com/lp/mono/) (OFL), self-hosted via Fontsource
