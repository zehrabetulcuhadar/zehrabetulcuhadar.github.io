# Learning Galaxy by Zero

Source of my personal site: **https://zehrabetulcuhadar.com**

The site has two faces built from the same repository: a light, fast home page, and a 3D galaxy where every
topic I study is a planet and every post is a star. Posts are not written here; they come from the
[`learning-sky`](https://github.com/zehrabetulcuhadar/learning-sky) repository at build time.

## What lives where

| URL                                       | What                                                                       | Built with                                                                   |
| ----------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `/` and `/en/`                            | Home page: one long page that goes from the night sky down to a rooftop    | Static HTML + CSS, a small script, one Svelte island. No Three.js.           |
| `/galaxy/`                                | The galaxy: planets with characters, cat-moon, telescope, neighbor planets | Three.js. Loaded only on this URL.                                           |
| `/rooms/`                                 | Rooms you can land in from a planet                                        | A prebuilt single file in `public/rooms/` (built elsewhere, not edited here) |
| `/planet/`, `/en/planet/`                 | My GitHub contributions as a furry, cat-headed planet you can turn         | Three.js, loaded only here. Data: `planet.json` from the profile repository  |
| `/post/…`, `/en/post/…`                   | One page per post                                                          | Static HTML, readable by search engines                                      |
| `/posts/`, `/en/posts/`                   | All posts                                                                  | Static HTML                                                                  |
| `/rss.xml`, `/en/rss.xml`, `/sitemap.xml` | Feeds and sitemap                                                          | Generated at build time                                                      |

The telescope on the home page rooftop leads to the galaxy; the galaxy links back to the home page.

## Tech choices, and why

- **Astro 7, static output.** Every page is ready-made HTML at build time. Each language has its own URL
  (`/`, `/en/`), so there is no client-side language switching on the home page.
- **Three.js only on `/galaxy/`.** The 3D scene is heavy, so the home page never loads it. Planet characters are
  drawn in code (not images) and loaded lazily (`src/scripts/galaxy/characters/index.ts`). Distant parts use
  simplified geometry made with **meshoptimizer** (`src/scripts/galaxy/lod.ts`). **Lenis** smooths scrolling in the galaxy.
- **Svelte 5, one island.** The sky settings panel (`SkySettings.svelte`: season, flying particles, eclipses) is the only
  stateful part of the home page. Svelte compiles it to small plain JavaScript with no runtime library, and it loads
  when the page is idle (`client:idle`). Everything else stays plain HTML.
- **Web Worker + OffscreenCanvas.** The home sky (real stars around Orion, constellations, snow/petals/leaves) is drawn
  off the main thread (`src/scripts/home/sky.worker.ts`), so scrolling and clicks never wait for drawing. Browsers without
  OffscreenCanvas run the same code on the page.
- **Modern platform features instead of libraries:** cross-document View Transitions, scroll-driven CSS animations,
  the Popover API for menus and panels, and Speculation Rules to prerender a post before it is clicked.
- **One font: Texturina,** self-hosted in `public/fonts/` (only Latin + Latin Extended, which covers Turkish).
  Code blocks use **JetBrains Mono**. A metric-matched fallback keeps the page from jumping when the font arrives
  (`src/styles/fonts.css`).
- **Posts rendered at build time** with **marked** and **shiki** (syntax highlighting), so post pages ship no
  highlighting code.
- **Contact form on a Cloudflare Worker.** GitHub Pages cannot send email, so the form posts to a small Worker
  (`worker/`) that checks the origin, a honeypot, **Cloudflare Turnstile** and rate limits, then sends the message
  with **Resend**. Secrets stay in Cloudflare; the message itself is never stored.
- **A content security policy** is written into the home, gate and planet pages at build time (`integrations/home-csp.mjs`).
- **The commit planet** (`/planet/`) is modelled in Blender by
  [planedaro/commit-planet](https://github.com/planedaro/commit-planet) and exported as a small mesh plus two cube maps
  (`public/planet/`). The browser adds the fur (the skin drawn up to 24 times, a little further out each time) and builds
  everything that depends on data: collar, tree, satellites, butterflies, fireflies. The data is the `planet.json` a
  nightly job writes to my profile repository; it is read at build time and again in the browser, so the numbers match the
  README picture. If neither works, the page still opens with a picture.

## Getting started

Requires Node.js 22.23.4 or newer (CI uses Node 24).

```bash
npm install
npm run dev           # http://localhost:4321
npm run build         # builds into dist/
npm run preview       # serves dist/
npm run format        # Prettier
npm run format:check
```

Local settings go in `.env` (copy `.env.example`; `.env` is never committed). All values are optional:

- `PUBLIC_CONTACT_ENDPOINT`, `PUBLIC_TURNSTILE_SITE_KEY`: the contact form. If either is empty, the form is not shown.
  Turnstile only works on the live site, so keep them off locally.
- `PUBLIC_FORM_DEMO=1`: shows the form locally without sending anything.
- `SKY_DIR`: where to read posts from (see below). `SKY_BASE`: read posts from another URL (testing only).

## Where the posts come from

`src/data/sky.ts` reads posts while the site builds:

1. From `SKY_DIR`, or from a sibling `../learning-sky` folder if it exists. Locally this shows posts that are not pushed yet.
   CI and the live build check that repository out into `.sky` and use this path too.
2. Otherwise from GitHub, file by file (`sky.json` plus each post's `README.tr.md` / `README.en.md`).

Only posts with `status: "published"` and a date that has arrived are shown. Publishing a post means pushing it to
`learning-sky`; that repository then triggers this site's deploy. **Never add post content to this repository.**

## Project structure

```text
src/
  pages/            routes: index (tr), en/, galaxy/, post/, posts/, en/post/, en/posts/, gate/, en/gate/, planet/, en/planet/, 404, rss, sitemap; old Turkish URLs redirect
  layouts/          Home.astro (home page shell) · Base.astro (galaxy and post pages shell)
  components/
    HomePage.astro  the home page, shared by / and /en/
    home/           home sections: Hero, About, Growth (+ Observatory), Writing, Soon, Contact, Rooftop;
                    Nav, SkyDial, SkySettings.svelte, Constellation, Logo, ToTop
    GalaxyPage.astro, Intro.astro, Reader.astro   the galaxy, its opening and its post reader
    PlanetPage.astro  the commit planet, shared by /planet/ and /en/planet/
    PostPage.astro, PostList.astro, PostShell.astro, Seo.astro
  data/
    home.ts         home page copy (tr + en)
    site.ts         experience, skills, links, planets, Spotify playlists (shared by home and galaxy)
    sky.ts          post loader (see above)
    planet.ts       commit planet: planet.json loader and page copy (tr + en)
    graph.ts        the "growth" knowledge graph; a topic's star lights up when a post carries its tag
    constellation.ts  star-drawn lettering (ZBÇ and section titles), computed at build time
    eclipses.ts     real solar/lunar eclipse times 2027–2030 (NASA); the home sky shows them live
    real-sky.ts     GENERATED star data, do not edit (see scripts/)
    seo.ts, rss.ts  structured data and feeds
  scripts/
    home/           home page script, sky drawing + worker, season/eclipse logic, contact form
    galaxy/         the 3D scene; planet characters in galaxy/characters/
    planet/         the commit planet: view.ts (scene), fur, eyes, collar, tree, orbiters
    main.ts, intro.ts, i18n.ts, ...   galaxy page scripts and texts
  styles/           home.css, home-skin.css, galaxy-skin.css, fonts.css, ...
worker/             contact form server (Cloudflare Worker), deployed separately
integrations/       home-csp.mjs (build-time content security policy)
scripts/            make-real-sky.mjs: regenerates src/data/real-sky.ts (run by hand, not part of the build)
public/             fonts, commit planet model (planet/), favicon, og image, robots.txt, llms.txt, prebuilt rooms (rooms/; odalar/ redirects)
design/             design experiments, not deployed
```

## Handy for testing

- Add `?zaman=2027-08-02T10:07Z` to the home page URL to open it as if it were that moment (season and eclipse follow).
  The sky settings panel can also play an eclipse right away.

## Branches and contributing

`main` is the live site, `dev` collects finished work, and every change gets a short-lived branch from `dev`
(`feat/…`, `fix/…`, `style/…`, `docs/…`, `chore/…`). Commit messages follow Conventional Commits.
The full workflow (pull requests, releases, hotfixes, secrets) is in [CONTRIBUTING.md](CONTRIBUTING.md).

## Deployment

`.github/workflows/deploy.yml` builds and publishes the site to GitHub Pages:

- on every push to `main` (merging `dev → main` deploys),
- when `learning-sky` publishes a post (`learning-sky-updated` event),
- every day at 03:17 UTC as a fallback,
- manually from the Actions tab.

Pushing to `dev` or a work branch never deploys. The contact Worker is deployed by hand from `worker/` with
`npx wrangler deploy`, independently of the site.

## License

© 2026 Zehra Betül Çuhadar. All rights reserved. This repository is public so the site can be built and so visitors
can see how it works, but it is **not open source**: code, design, characters, animations and texts may not be copied,
modified, redistributed or used commercially. See [LICENSE](LICENSE). Third-party libraries and fonts keep their own
licenses.
