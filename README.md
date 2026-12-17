# charliecrane.dev

Personal site for **Charlie Crane** — senior test engineer, automation & DevOps,
served at <https://charliecrane.dev> (the old domain 308-redirects here; see
`vercel.json`). The repo is still called `testingcharlie`. A
calm, single-page site: a short bio, the tools I'm reaching for (with a
language bar computed from my repos), real GitHub activity (a full-year
contribution calendar, a repo filter and recent commits, all baked at build
time and refreshed nightly) and the writing list. Light (ivory) and dark
themes, with a circular reveal on the toggle.

Built with plain HTML, CSS and TypeScript — no framework, no bundler. The
TypeScript compiles with `tsc` to `dist/` and the page renders itself from a
typed data model in the browser.

## Structure

```
index.html              Page shell: fonts, anti-FOUC theme boot, #app mount
styles/tokens.css       Design tokens (light + dark) as CSS custom properties
styles/base.css         Reset, typography, focus, view-transition rules
styles/header.css       Header, nav, icon buttons, mobile menu
styles/sections.css     Hero, the shared section shell + hover, about
styles/tools.css        Tools: language bar and tool grid
styles/activity.css     Activity: calendar, repo filter, commit list
styles/writing.css      Writing rows
styles/footer.css       Footer
styles/blog.css         Blog post + index pages
styles/fonts.css        @font-face for the self-hosted (same-origin) web fonts
src/
  types.ts              All domain interfaces (the compile-time contract)
  config.ts             Hand-authored content + settings  ← edit this
  posts.generated.ts    Blog manifest, generated from content/blog/*.md
  seed.ts               Activity data, read from the build-baked GitHub module
  dom.ts                Typed element helpers (el, linkTo, externalLink…)
  time.ts               relativeTime() for commit ages
  tools.generated.ts    Tool list, generated from content/tools.json
  activity/             Pure Activity logic: calendar layout + wording, selectCommits
  theme.ts              ThemeController (localStorage + prefers-color-scheme)
  theme-reveal.ts       Circular View Transitions theme reveal (instant fallback)
  icons.ts              Inline SVG icons (Simple Icons marks + line icons)
  menu.ts               Mobile menu disclosure
  reporting.ts          Dependency-free client error/RUM reporting seam
  sections/             One render module per section (header, hero, shell, about,
                        tools, language-bar, activity, contribution-calendar,
                        repo-filter, commit-list, writing, footer)
  app.ts                renderPage + mountApp/mountHeader (composition + wiring)
  main.ts               Entry point: builds real deps, calls mountApp
  blog-main.ts          Blog entry point: mounts the shared header
content/
  blog/                 Authored posts in Markdown (+ _template.md) ← write here
  tools.json            The curated Tools list ({name, url}), validated at build
  activity-repos.json   The Activity repo filter, in display order
static/                 Brand assets copied verbatim → public/ root
  favicon.svg, *.png, favicon.ico, og.png   icons + 1200×630 social card
  fonts/*.woff2         Self-hosted Geist + Geist Mono (variable, OFL.txt)
scripts/
  blog.mjs              Build-time blog engine (Markdown → HTML, manifest)
  build-blog-manifest.mjs  Writes src/posts.generated.ts (runs before tsc)
  build-site.mjs        Assembles the deployable bundle → public/
  github.mjs            GitHub bake: fetch, shape (levels, bots, shares), fallback
  build-github-activity.mjs  Writes src/github-activity.generated.ts (runs first)
  tools.mjs, build-tools-manifest.mjs  Validate content/tools.json → src/tools.generated.ts
  seo.mjs               SEO/social generators (OG, JSON-LD, robots, sitemap)
  gen-assets.mjs        Regenerate favicons + OG card (npm run gen:assets)
tests/
  unit/                 Vitest (jsdom) — render fns, theme, GitHub bake, CSP, SEO, blog
  e2e/                  Playwright (desktop + Pixel 7) — nav, theme, tools, activity,
                        responsive + touch targets, copy, axe in both themes, blog
vercel.json             Build/output settings + security headers (CSP etc.)
```

Each render function is pure — it takes typed data and returns a detached
`HTMLElement`, which makes the whole UI unit-testable in jsdom. `main.ts` is the
only module that reaches for real browser globals.

## Data & the GitHub API

The Tools language bar and the Activity section show **real** GitHub data,
never placeholders. It is **baked at build time only**: the browser makes no
GitHub API calls and the CSP's `connect-src` is `'self'`.

**The bake** (`scripts/github.mjs`, run by `scripts/build-github-activity.mjs`
→ the committed `src/github-activity.generated.ts`, read by `src/seed.ts`):

- **Contribution calendar and yearly total** ← GraphQL
  `contributionsCollection.contributionCalendar`: 53 Sunday-first weeks of
  daily counts. Levels come from the count: 0, 1–3, 4–9, 10–19 and 20+. This
  needs a token (below). Private contributions only count if "Include private
  contributions" is on in the GitHub profile settings.
- **Public repo count and profile URL** ← `GET /users/{user}`.
- **Commits** ← `GET /repos/{user}/{repo}/commits?per_page=10` for each repo in
  `content/activity-repos.json` (the Activity filter, in display order). Bot
  commits are dropped (a `Bot` account, a `[bot]` login or a `[bot]@…` email);
  the rest are merged newest first. "All repos" shows the newest 6; a repo
  chip shows that repo's (up to 10). The public _events_ API is not used: it no
  longer carries commit messages.
- **Language bar** ← `GET /users/{user}/repos?sort=pushed&per_page=50`, keeping
  public, non-fork, non-archived repos pushed in the last 6 months, then summing
  `GET /repos/{repo}/languages`. TypeScript, Python and CSS are shown and the
  rest is "Other"; the shares sum to exactly 100. The caption's month is the
  start of that window.

**Timestamps are formatted at render, not at build.** Each commit carries its
ISO date and the age ("2h ago") is computed against the visitor's clock, so an
older bake never claims its newest commit was "just now".

> The bake is resilient: a network or token failure keeps the last committed
> `github-activity.generated.ts` and never fails the build. A tokenless build
> also keeps a committed calendar rather than replace it with an empty one.
> If a local build rewrites the generated file, `git checkout --` it unless you
> mean to commit fresh data.

### The token (`GITHUB_TOKEN` or `GH_CONTRIB_TOKEN`)

The calendar and the contribution total need a token; everything else is
public. The build reads `GITHUB_TOKEN`, falling back to `GH_CONTRIB_TOKEN` (the
name already set on Vercel). Without either, the section shows just the public
repo count: no invented grid.

1. Create a **read-only** token: a fine-grained PAT (no extra scopes for public
   data) or a classic PAT with `read:user`.
2. Add it to the **Vercel** project → Settings → Environment Variables as
   `GITHUB_TOKEN`. It is a build secret and never reaches the browser.
3. Locally, copy `.env.example` to `.env` and fill it in, or run
   `GITHUB_TOKEN=xxx npm run refresh:github`.

### The nightly rebuild (`refresh-github-activity.yml`)

Vercel only builds on a push to `main`, so without a schedule the data would
freeze. [`.github/workflows/refresh-github-activity.yml`](.github/workflows/refresh-github-activity.yml)
pings a **Vercel Deploy Hook** nightly (06:17 UTC) and on `workflow_dispatch`,
and the rebuild re-bakes everything together. Nothing is committed.

One-off setup:

1. Vercel → Project → Settings → Git → **Deploy Hooks** → create one on `main`
   and copy the URL.
2. GitHub → repo Settings → Secrets and variables → Actions → add it as
   `VERCEL_DEPLOY_HOOK_URL`. Anyone holding that URL can trigger a deploy, so it
   belongs in a secret.

## Writing (the blog)

Posts are authored in **Markdown** and rendered to static HTML **at build
time** — no client-side Markdown, no framework, and the strict CSP is preserved
(every post reuses the same theme-boot script, so the existing pinned hash
covers it).

To publish a post:

```bash
cp content/blog/_template.md content/blog/2026-07-18-my-post.md   # name it <date>-<slug>.md
$EDITOR content/blog/2026-07-18-my-post.md                        # fill in frontmatter + body
BLOG_INCLUDE_DRAFTS=1 npm run dev                                 # preview while it's a draft
$EDITOR content/blog/2026-07-18-my-post.md                        # delete the `draft: true` line
npm run dev                                                       # build + preview for real
```

The leading `yyyy-mm-dd-` in the filename is stripped for the URL, so that file
is served at **`/blog/my-post`**. Files whose name starts with `_` are ignored.

**Drafts.** Otherwise, _presence in `content/blog/` is publication_ — so
`_template.md` carries `draft: true` and a copy of it starts unpublished.
A draft is excluded from the manifest, the `/blog` index and its own page, and
publishing is the deliberate act of deleting that one line. Preview a draft
with `BLOG_INCLUDE_DRAFTS=1`.

This matters because `src/posts.generated.ts` is **tracked but generated**: any
build regenerates it from whatever sits in `content/blog/`, including files git
doesn't track. Before the draft flag, building with an unfinished post on disk
silently baked its title and blurb into that tracked file, and committing it
published the post. CI cannot catch this — a fresh checkout has no untracked
files — so `tests/unit/blog-drafts.test.ts` fails the local `npm run check` if a
draft, or a post whose source git doesn't track, ever reaches the manifest. (If
you previewed with `BLOG_INCLUDE_DRAFTS=1`, run `git checkout --
src/posts.generated.ts` before committing.)

What the build does (`npm run build:site`), in order:

1. `scripts/build-blog-manifest.mjs` reads `content/blog/*.md` and writes
   `src/posts.generated.ts` — the typed list the homepage **Writing** section
   and the `/blog` index render from (date + reading time are derived for you).
2. `tsc` compiles the site (now including the manifest).
3. `scripts/build-site.mjs` renders each post to `public/blog/<slug>.html` plus
   a `public/blog/index.html` listing.

Frontmatter fields: `title`, `date` (ISO `yyyy-mm-dd`), `blurb`, optional
`description` (meta; falls back to `blurb`), optional `tags` and optional
`draft` (`true` keeps the post out of every build output). Post images
must be self-hosted (the CSP allows same-origin and `data:` images only).

## Getting started

```bash
npm install          # install dev dependencies
npm run build        # compile TypeScript → dist/
npm run serve        # serve the static site locally
# or, in one step:
npm run dev          # build + serve
```

While working, `npm run watch` recompiles on save.

## Testing

```bash
npm run lint         # Biome lint + format check (no writes)
npm run lint:fix     # Biome: apply safe lint + format fixes
npm run typecheck    # tsc for src (build config) and tests (test config)
npm test             # Vitest unit tests
npm run coverage     # Vitest with coverage (95% line/branch/fn/stmt gate)
npm run test:e2e     # Playwright end-to-end (desktop + mobile, incl. axe-core)
npm run lighthouse   # Lighthouse CI on the built bundle (all four categories ≥ 95)
npm run check        # lint + typecheck + coverage + build, all in one
```

First-time Playwright setup needs a browser: `npx playwright install chromium`.
`npm run lighthouse` needs a local Chrome (CI uses the runner's). Without one,
point it at Playwright's Chromium, e.g.
`CHROME_PATH=~/.cache/ms-playwright/chromium-*/chrome-linux64/chrome`. The
e2e server runs on port 4187. Linting/formatting is [Biome](https://biomejs.dev)
(`biome.json`) — chosen because it doesn't depend on the classic TypeScript
compiler API, so it works with the TS 7 native build (unlike eslint/gts).

### Security & quality gates in CI

- **CodeQL** — static analysis (SAST) of the TS/JS on every PR + weekly. This is
  the right scanner for a static, backend-less site; a DAST tool like OWASP ZAP
  needs a running attack surface (forms, auth, a server) this site doesn't have.
- **Dependency audit** — `npm audit --omit=dev` gates the dependencies that
  actually ship (currently none — everything is build/dev tooling). Dev-tooling
  advisories are left to Dependabot rather than failing the build.
- **Lighthouse** — hard-gates performance, accessibility, best practices and
  SEO at 0.95 on the home page, a blog post and the blog index.
- **axe-core** — the e2e suite scans the home page in both themes (colour
  contrast included), the open mobile menu and the blog with no violations.
- **Pinned actions** — every GitHub Action is pinned to a commit SHA (with a
  version comment); Dependabot keeps the SHAs current.

## Deployment

The site deploys to [Vercel](https://vercel.com) as a plain static site — there
is no framework preset and no server.

`npm run build:site` compiles the TypeScript and then runs
`scripts/build-site.mjs`, which assembles a **`public/`** directory containing
_only_ what the browser needs:

```
public/
  index.html
  styles/*.css
  dist/**/*.js      compiled modules only — no .ts, .d.ts or source maps
```

Nothing else from the repo (`src/`, `tests/`, tooling configs, `package.json`,
`node_modules`) is copied in, so none of it is reachable as a URL on the live
site. `vercel.json` pins this contract so the dashboard needs no manual setup:

- **Build Command** `npm run build:site`
- **Output Directory** `public`
- **Framework Preset** Other (`"framework": null`)
- `cleanUrls` is on, so `public/blog/my-post.html` serves at `/blog/my-post`.
  Blog pages are generated from Markdown — see [Writing](#writing-the-blog).

`vercel.json` also sends security headers on every response: a strict,
**same-origin Content-Security-Policy** — scripts limited to same-origin plus
the one inline boot script (pinned by sha256 hash), styles and fonts to
same-origin only (the web fonts are self-hosted), and connections to
same-origin only — plus `X-Content-Type-Options`, `X-Frame-Options`,
`Referrer-Policy`, `Strict-Transport-Security` and `Permissions-Policy`. A unit
test (`tests/unit/csp.test.ts`) keeps the pinned script hash in sync with
`index.html` and asserts no third-party font origin creeps back in, so the
policy can never silently start blocking the page.

The Playwright suite serves this same `public/` bundle, so the e2e tests
exercise exactly what Vercel ships.

### SEO, social & icons

The canonical link, Open Graph / Twitter card and JSON-LD `Person` + `WebSite`
are generated at build from `siteConfig.seo` (`scripts/seo.mjs`) — one source,
no hand-maintained duplicate in the head. The same build step emits `robots.txt`,
`sitemap.xml` and `site.webmanifest`. Favicons, the apple-touch-icon and the
1200×630 `og.png` live under `static/` and are regenerated from
`static/favicon.svg` + the fonts with `npm run gen:assets` (headless Chromium).
Set the production origin once via `siteConfig.seo.siteUrl`.

## Theming

Colours are entirely driven by CSS custom properties defined in
`styles/tokens.css`. `ThemeController` sets `data-theme="light|dark"` on
`<html>`, initialising from `localStorage` (key `theme`; a choice saved under
the old `tc-theme` key is migrated) then the OS `prefers-color-scheme`, and
persists the user's choice. A tiny inline script in `index.html` applies the
theme and the matching `theme-color` before first paint, so there's no flash.
The toggle reveals the new theme as a circle growing from the button (View
Transitions API), and switches instantly without it or under reduced motion.

## Making it yours

All hand-authored content lives in `src/config.ts`:

- **Tools** — edit `content/tools.json` (`{ "name", "url" }` per tool); the
  build validates it and regenerates `src/tools.generated.ts`.
- **Activity filter** — edit `content/activity-repos.json` (repo names under
  Charlie-C-1266, in chip order); the next bake fetches their commits.
- **Socials** — GitHub, LinkedIn and Portfolio & CV in `socials[]`.
- **Copy** — `hero`, `about`, `tools`, `activity` and `footer` hold the on-page wording.
- **UI strings** — every fixed on-page label (section labels like `~/writing`,
  the "Get in touch" button, the theme-toggle text, the "coming soon"
  placeholder) lives in `ui`, so there are no words
  hard-coded in the render layer to hunt down.
- **Writing** — posts are authored as Markdown in `content/blog/` and generated
  at build time; see [Writing](#writing-the-blog). Remove the sample post
  (`content/blog/2026-07-17-hello-world.md`) once you publish a real one.

Related: Charlie's portfolio lives at
<https://charlie-c-1266.github.io/my-portfolio/> and is slated for a restyle to
match this site's token system.
