# AGENTS.md

Instructions for AI coding agents working in this repo.

## What this is

A desktop-OS-style portfolio: Vue 3 + Pinia + Vue Router (hash history) + Vite, deployed to GitHub
Pages at `/OS-Portfolio/` (`vite.config.js` picks the base from `VITE_BASE`, else `GITHUB_ACTIONS`).

## Facts come from the knowledge base

Nothing about Avishake is typed into components. `npm run knowledge` (run before `dev` and
`build`) fetches the approved public export into `src/knowledge/` (git-ignored,
sha256-checked against the manifest) and copies the generated résumé to
`src/assets/Avishake_Adhikary_Resume.pdf` (also git-ignored). `src/knowledge.js` is the only
module that reads it: name, headline, tagline, email, profile links, the journey (oldest first:
school stages and degrees, work, publications with DOI links, honors, ventures founded, life
events; `journeyKinds` drives the Timeline's filter), recent projects and skills. A missing file
fails the build.

- Local: `PKB_SOURCE=../personal-knowledge-public npm run dev`, or an unapproved preview with
  `PKB_SOURCE=../personal-knowledge-base/.cache/preview PKB_ALLOW_PREVIEW=1` (refused in CI).
- A wrong fact is fixed in `personal-knowledge-base` and published, never here.
- Site-only content stays here: photos and videos (mapped to journey ids in the `MEDIA` table
  of `Timeline.vue`), certificate scans, music, wallpapers, the YouTube and support links.
- The sign-in PIN is the current year from the OS clock (`LoginScreen.vue`); the tests run it
  with a fixed 2031 clock.

## Design language

The look follows `design-language` (signal red, JetBrains Mono display, Inter body, Geist Mono HUD
labels, `// title` heads, `~/name` signature, CRT layer). Copies of the kit, never imported
across repos: `src/assets/css/tokens.css`, `src/assets/css/motion.css`,
`src/lib/{settings,motion,ticker,loader}.js`. `src/assets/css/base.css` maps the tokens onto the OS
variables and adds `.hud`, `.panel`, `.bg-grid` and `.crt-layer`.

- Settings live in one localStorage record (`avishake-os::settings`), shared with `lib/settings.js`;
  the head script in `index.html` applies motion, CRT and theme before the first paint.
- Motion is Full by default. Settings → System offers Full / System / Reduced and the CRT toggle;
  `html[data-motion=reduced]` ends every animation. Reveal motion uses `effects()` from
  `lib/motion.js` (see `Timeline.vue`).
- Intentional divergences from the portfolio: the accent picker and the light theme stay
  (the light theme hides the CRT layer).

## Media

- `media/originals/` holds the source images, video and music. They are never deployed.
- `src/assets/` holds the generated copies. Never edit them by hand: change the original, then run
  `npm run media:optimize` (`media/optimize.mjs`, its own dependencies in `media/`). Reference the
  generated names (`.webp` for images).
- Icons ship as SVG, edited in place:
  - `src/assets/icons/*.svg`: desktop and app icons, drawn on a 48 grid in the design language (2px strokes, warm neutrals, the owner's hues).
  - `src/assets/icons/ui/*.svg`: 68 interface icons (taskbar, window chrome, media, files), 24 grid, `currentColor` with an optional `--icon-accent`. `src/assets/icons/ui/README.md` lists them.
- The boot screen measures real work only (`src/lib/loader.js`, no timers): the design
  language's fonts, the desktop icons, profile picture and lock screen (streamed bytes, then
  decoded), and the code of the taskbar's pinned apps. Those apps then open without a loading
  screen; any other app's window shows loading exactly while its code chunk loads
  (`loadApp` in `src/apps/registry.js`). Apps load their own media lazily.
- Social card: `public/og.png`, generated from `.github/og.svg` by design-language's
  `scripts/og.mjs`; never edit it here.

## Commands and checks

- `npm run lint` (zero warnings), `npm run build`, `npm test`. `npm test` runs Playwright on `dist/`:
  boot, lock, guest sign-in and every app (`#/app/<id>`) in Chromium, Firefox and WebKit with a
  silent console, no failed requests and no horizontal overflow, then the low-spec budget alone
  (CPU 4x slower, software GL). Outside hosts are answered locally by the tests only.
- `npm audit` must stay at zero in both the root and `media/`.
- Maintenance: `.github/workflows/maintenance.yml` (owner or fleet button only) runs
  `scripts/maintenance.mjs` with `.github/update-policy.json`. `scripts/maintenance.mjs`,
  `tests/lowspec.mjs`, `tests/serve.mjs` and the maintenance workflow are copies from
  `design-language/templates/`; change them there.

## Verify before finishing

`npm run lint`, `npm run build`, `npm test` (all three engines + low-spec). Every bug gets a
regression test in `tests/os.spec.mjs`.

<!-- ecosystem:start -->
## Ecosystem (shared by every repo; edit the canonical copy in design-language/templates/ECOSYSTEM.md)

This repo is one of ten owned by Avishake Adhikary (GitHub id 32614982). Each repo works on
its own; this section is the shared map, so a session opened in any single repo knows how it
fits. When all repos are cloned side by side in one folder, relative paths such as
`../personal-knowledge-public` work as written.

| Repo | Visibility | Role |
|---|---|---|
| `personal-knowledge-base` | private | Canonical facts (YAML entities + JSON Schemas), `pkb` CLI, MCP server, owner dashboard and contact gate (Cloudflare Workers). The only place facts change. |
| `personal-knowledge-public` | public, generated | Fail-closed export of approved public facts: `/v1/*.json`, `v1/llms/*.md`, schemas, types, sync client. One orphan commit; never edited by hand. Served at https://avishakeadhikary.github.io/personal-knowledge-public/ |
| `career-documents` | private | Tailored CVs and cover letters generated from the knowledge graph (Markdown, HTML, PDF, DOCX); every bullet cites fact ids. |
| `design-language` | public | Design system from the portfolio: tokens, foundations, recipes, templates (`maintenance.yml`, tests), agent skills. |
| `avishakeadhikary.github.io` | public | Portfolio and design authority. Owns the origin root: `robots.txt`, `/llms.txt`, `/.well-known/`, `/design/tokens.json`. |
| `Neural-Nexus-Studios` | public | The owner's one-person studio site (products, Store listings, legal pages). |
| `blog` | public | "monolog" blog; posts are Markdown, edited locally or in the dashboard's blog editor. |
| `OS-Portfolio` | public | Desktop-OS-style portfolio (Vue). |
| `3D-Portfolio` | public | Physics-driven 3D portfolio (vanilla ES modules, vendored three.js + Rapier). |
| `steam-profile-enhancer` | public | Standalone tool. Never consumes knowledge; only dependency updates are allowed. |

How facts flow:
1. The owner edits `personal-knowledge-base` (dashboard, CLI, or an AI change proposed as a PR).
2. `pkb publish` runs every gate: schema validation, visibility allowlist, the owner's approval
   hash, embargo dates, leak scan. Any failure publishes nothing.
3. Sites fetch only what they need at build time with `scripts/sync-knowledge.mjs`
   (sha256-checked against the manifest; failure fails the build, so the last deploy stays live).
   `PKB_SOURCE` overrides the source (a URL or a local folder). Fetched files are git-ignored.
4. A local preview export (`pkb preview`) skips only the approval gate; the sync client refuses it
   in CI and unless `PKB_ALLOW_PREVIEW=1`, so unapproved data never ships.

How design flows: the portfolio's `globals.css` → `/design/tokens.json` → `design-language`
token files → each site adapts them (recorded divergences allowed). The portfolio's look never
changes without the owner's approval.

Rules that hold in every repo:
- Never invent facts (dates, metrics, employers, titles, skills). Facts come from the knowledge
  base; a site-only fact needs the owner's confirmation. Ask instead of guessing.
- Unknown visibility is private. The phone number and birth year never appear in public output.
  Photos may be shown but not used for AI training or likeness generation.
- Only the owner modifies or approves anything. Being signed in to GitHub as the owner is the
  approval; agents never record approvals and never push to `main` of the knowledge base.
- Free tiers only, no databases: Git is the database and the audit trail.
- Zero console errors or warnings, `npm audit` at zero, every bug gets a regression test.
- Motion is Full by default; only an explicit Performance/Reduced setting reduces it.
- How things are built: `design-language/PRINCIPLES.md` (security, then truth, then a working
  product, then performance and motion; SVG first, no GIFs; loading screens measure real work;
  every resource released; GPU first with CPU fallback; work off the UI thread). New or
  existing repo, and ready-made agent prompts: `design-language/GUIDE.md`.
- Every website has a social card (Open Graph image made from SVG, `components/opengraph.md`).
- Dependencies: `.github/update-policy.json` + `maintenance.yml` (owner or the fleet button only).
- Funding: `.github/FUNDING.yml` is identical in every repo; the canonical copy is
  `design-language/templates/github/FUNDING.yml` (never edit a copy).
- Community health files (code of conduct, contributing guide, security policy, support, issue
  and pull request templates) come from the public `AvishakeAdhikary/.github` repository, which
  GitHub applies to every repo without its own; add one to a repo only to override it.
<!-- ecosystem:end -->
