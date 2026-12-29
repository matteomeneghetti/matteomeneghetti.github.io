# meneghetti.dev

Personal site of Matteo Meneghetti: interactive landing page, unified CV, projects, and technical notes.
Built with [Astro](https://astro.build) and deployed to GitHub Pages.

## Where to edit what

| Want to change… | Edit this file |
| --- | --- |
| Jobs, roles, skills, education, publications, email, socials | [`resume.json`](resume.json) ([JSON Resume](https://jsonresume.org/schema)) |
| Hero copy, 3D tab descriptions, jump-link toggle (`showJumpLinks`), `/hire` copy, availability | [`src/data/site.ts`](src/data/site.ts) |
| Colors (Daylight & Obsidian themes), fonts, spacing | [`src/styles/global.css`](src/styles/global.css) |
| Hero 3D Bioreactor / 6-DOF Arm / SCADA / PCB Bring-Up scenes | [`src/components/demos/hero/`](src/components/demos/hero/) (`biotech.ts`, `robotics.ts`, `software.ts`, `embedded.ts`) |
| Piccolo 4-vessel fleet & online trend monitor | [`src/components/demos/piccolo/fleet.ts`](src/components/demos/piccolo/fleet.ts) |
| Exor IEC 61131-3 FBD + Conveyor & SCARA cell | [`src/components/demos/exor/cell.ts`](src/components/demos/exor/cell.ts) |
| ALTAIR ForceCAST PID physics & default gains (`DEFAULT_PID_GAINS`) | [`src/components/demos/altair/force-pid.ts`](src/components/demos/altair/force-pid.ts) |
| Long-form project write-ups & notes | `src/content/projects/*.md(x)` and `src/content/notes/*.md(x)` |

## Project layout

```text
resume.json                       # Single source of truth for CV data
public/                           # favicon.svg, apple-touch-icon.png, og-image.png, CNAME
src/
  data/site.ts                    # All editable website copy & feature toggles
  lib/
    resume.ts                     # resume.json helpers & chapter grouping
    content.ts                    # Markdown content collections (projects & notes)
    canvas.ts                     # Shared HiDPI Retina canvas, palette sync & loop
    math3d.ts                     # Shared 3D vector & wireframe helpers
  components/
    layout/                       # Header, Footer, Logo, Socials, Icon
    ui/                           # Tags, NoteList, ProjectCard
    cv/                           # Printable A4 /cv page & split timeline
    demos/                        # Interactive engineering demos (.astro shell + .ts logic)
      HeroStage.astro + hero/     # Deeptech, Robotics, Software & Embedded 3D scenes
      PiccoloFleet.astro + piccolo/
      ExorCell.astro + exor/
      ForceControlSim.astro + altair/
  pages/                          # Astro routes (/, /cv, /hire, /projects, /notes, /rss.xml)
  styles/global.css               # Design tokens & base typography
```

Entries with `draft: true` in their frontmatter show up in `npm run dev` and are omitted from
production builds. Frontmatter schemas live in [`src/content.config.ts`](src/content.config.ts).

To export a PDF of the CV, use **Save as PDF** on `/cv` (or print the page); a dedicated
print stylesheet lays it out for A4.

## Develop

Requires Node ≥ 22.23.

```sh
npm install
npm run dev       # http://localhost:4321, drafts visible
npm run build     # astro check + static build -> dist/
npm run preview   # serve dist/ locally
```

## Deploy

Every push to `master` triggers [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml),
which builds the site and publishes `dist/` to GitHub Pages. The custom domain comes from
[`public/CNAME`](public/CNAME).

## Credits

- UI icons: [Lucide](https://lucide.dev) (ISC)
- Brand logos: [Font Awesome Free](https://fontawesome.com) brands (CC BY 4.0)
- Fonts: [Space Grotesk](https://floriankarsten.github.io/space-grotesk/), [Inter](https://rsms.me/inter/), and [IBM Plex Mono](https://www.ibm.com/plex/) (OFL), self-hosted via Fontsource
