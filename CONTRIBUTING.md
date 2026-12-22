# Contributing

This is the source of my personal site, **zehrabetulcuhadar.github.io**. It is a personal project, not open source (see [`LICENSE`](LICENSE)), so this file is mostly a working agreement with myself and with the AI assistant I build it with. It describes how branches, commits, pull requests and releases work here, and the few rules that keep the live site safe.

If you are a visitor and spot a bug or a typo, an issue is very welcome. Please do not open pull requests with code changes; I cannot accept them under the license.

---

## Contents

1. [The short version](#the-short-version)
2. [Branches](#branches)
3. [Branch names](#branch-names)
4. [Commit messages](#commit-messages)
5. [Day-to-day workflow](#day-to-day-workflow)
6. [Pull requests](#pull-requests)
7. [Releases and versions](#releases-and-versions)
8. [Hotfixes](#hotfixes)
9. [Working with an AI assistant](#working-with-an-ai-assistant)
10. [Secrets and configuration](#secrets-and-configuration)
11. [Deployment](#deployment)
12. [Where the posts come from](#where-the-posts-come-from)
13. [Before you commit](#before-you-commit)
14. [Command cheat sheet](#command-cheat-sheet)

---

## The short version

- `main` is the live site. Nothing is committed to it directly.
- `dev` is where finished, tested work collects before it goes live.
- Every piece of work gets a short-lived branch from `dev`, named like `feat/contact-form`.
- Work branches merge into `dev` through a pull request, then get deleted.
- When `dev` is ready, a `dev → main` pull request ships it, and the release gets a tag like `v2.0.0`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/): `feat(home): add star knowledge graph`.
- **One work branch at a time.** The local folder can only have one branch checked out, and AI-assisted changes are written straight into that folder.
- **Never commit `.env`, `.dev.vars` or any key.** Secrets live in Cloudflare; public build values live in GitHub Actions variables.

---

## Branches

| Branch   | What it is                   | Who writes to it                     | Lifetime     |
| -------- | ---------------------------- | ------------------------------------ | ------------ |
| `main`   | Exactly what is live         | Only merges from `dev` (or a hotfix) | Permanent    |
| `dev`    | Integration of finished work | Merges from work branches            | Permanent    |
| `feat/…` | One feature, fix, or change  | Me (and AI-assisted edits)           | Hours → days |

```
main  ──●────────────────────────────●───────────  (v2.0.0)   live
         \                          /
dev       ●──────●─────────●───────●───────────────           integration
           \    /  \      /
feat/x      ●──●    \    /
fix/y                ●──●
```

**`main` is protected** by a repository ruleset: it cannot be deleted and cannot be force-pushed. Treat it as read-only from your own machine. The only ways in are a `dev → main` pull request or a hotfix pull request.

**`dev` is the default place to start.** Always branch from an up-to-date `dev`, never from `main` (except for hotfixes) and never from another work branch.

Work branches are deleted after they merge. GitHub offers a "Delete branch" button on the merged pull request; locally, `git branch -d <name>` removes it.

---

## Branch names

Branch names use the same type prefixes as commit messages, then a slash, then a short description in **lowercase kebab-case** (words joined with `-`, no spaces, no Turkish characters, no capitals).

```
<type>/<short-description>
```

| Prefix      | Use it for                                                                   | Example                       |
| ----------- | ---------------------------------------------------------------------------- | ----------------------------- |
| `feat/`     | A new feature, page, section or visible behaviour                            | `feat/contact-form`           |
| `fix/`      | Something that was broken and now works                                      | `fix/galaxy-button-hover`     |
| `style/`    | Visual or design changes with no new behaviour (CSS, fonts, layout, colours) | `style/galaxy-home-look`      |
| `docs/`     | README, this file, code comments, design notes                               | `docs/readme-tech`            |
| `chore/`    | Dependencies, config, build, CI, cleanup                                     | `chore/remove-gsap`           |
| `refactor/` | Code restructured without changing what the user sees                        | `refactor/split-scene-module` |
| `perf/`     | Speed, bundle size, loading                                                  | `perf/lazy-planet-characters` |

Good names are short (2–4 words) and say _what_, not _how_: `feat/sky-settings-panel`, not `feat/new-svelte-component-for-the-settings`.

Avoid: `Feat/ContactForm`, `contact_form`, `zehra-test`, `yeni-iletisim-formu` (keep names English, like the code), `fix` (no description), `dev2`.

The same goes for the site itself: **URLs are English** (page paths like `/posts/` and `/gate/`, section anchors like `#about`, file names under `public/`), even on Turkish pages. When a URL changes, the old one keeps working as a redirect (see `redirects` in `astro.config.mjs`) for at least a year.

---

## Commit messages

Commits follow **Conventional Commits**, written in English, in the imperative mood ("add", not "added" or "adds"), lowercase after the colon, no full stop at the end.

```
<type>(<optional scope>): <summary, max ~72 characters>

<optional body: why this change, and anything surprising>

<optional footer: BREAKING CHANGE: …, Refs #12>
```

### Types

`feat`, `fix`, `style`, `docs`, `chore`, `refactor`, `perf`, `test`, `ci`, `build`, `revert` (the same words as the branch prefixes, plus a few that only make sense as commits).

### Scopes used in this repo

A scope is optional but helps when scanning history. Use the part of the site the change touches:

| Scope     | Area                                                    |
| --------- | ------------------------------------------------------- |
| `home`    | Home page (`/`, `/en/`), `src/components/home/`         |
| `galaxy`  | 3D galaxy (`/galaxy/`), `src/scripts/galaxy/`           |
| `posts`   | Post pages and list (`/post/…`, `/posts/`)              |
| `contact` | Contact form and `worker/`                              |
| `seo`     | Sitemap, RSS, structured data, `robots.txt`, `llms.txt` |
| `fonts`   | Fonts and typography                                    |
| `cursor`  | Custom cursor                                           |
| `404`     | Not-found page                                          |
| `i18n`    | Turkish / English texts                                 |
| `deps`    | Dependency updates                                      |
| `deploy`  | `.github/workflows/`                                    |

### Examples

```
feat(contact): add contact form with Turnstile and rate limits
feat(home): add star knowledge graph to growth section
fix(galaxy): keep planet labels visible on short screens
style: use Texturina as the only site font
style(home): restyle form as viewfinder frame
perf(galaxy): load planet characters lazily
docs: add contributing guide with branch and release rules
chore(deps): update astro to 7.4
chore: remove unused gsap dependency
ci(deploy): pass public form variables to the build
```

A longer one, with a body:

```
fix(galaxy): restore planet characters after stale scene.ts overwrite

An older copy of scene.ts replaced the current one, so planets rendered
as plain spheres. Restored the version with LOD and lazy characters.
```

**Breaking changes** (for example, a URL that stops working) get a `!` after the type and a footer:

```
feat(posts)!: move post pages from /yazi/ to /post/

BREAKING CHANGE: old /post/… links now redirect; update external links.
```

### One commit, one idea

If a change touches fonts, the cursor and the 404 page, that is three commits, not one. In VS Code, stage only the files (or lines) that belong together, commit, then stage the next group. It makes history readable and makes a single change easy to revert.

---

## Day-to-day workflow

The whole loop, from starting a piece of work to it being in `dev`:

1. **Update `dev`.** Switch to `dev` and pull, so the new branch starts from the latest state.
   ```powershell
   git switch dev
   git pull
   ```
2. **Create the work branch.**
   ```powershell
   git switch -c feat/contact-form
   ```
3. **Make the changes** (by hand or with the AI assistant). Run the site locally and check it (see [Before you commit](#before-you-commit)).
4. **Commit in small, focused steps** with Conventional Commit messages.
5. **Push the branch.**
   ```powershell
   git push -u origin feat/contact-form
   ```
6. **Open a pull request into `dev`** on GitHub (base: `dev`, compare: `feat/contact-form`).
7. **Review the diff on GitHub**, then merge with **Squash and merge** and delete the branch.
8. **Back to `dev` locally**, pull, and remove the local branch.
   ```powershell
   git switch dev
   git pull
   git branch -d feat/contact-form
   ```

In VS Code, every step has a button: the branch name in the bottom-left corner switches or creates branches, the Source Control panel stages and commits, and **Sync Changes** pulls and pushes. The commands above are what those buttons do.

---

## Pull requests

### Work branch → `dev`

- **Title:** a Conventional Commit line, because with squash merge it becomes the commit on `dev`: `feat(contact): add contact form with Turnstile and rate limits`.
- **Description:** what changed and why, how it was checked (screen sizes, day/night, both languages), and screenshots or a short clip for anything visual.
- **Merge method:** **Squash and merge.** All the small "wip" commits of the branch become one clean commit on `dev`.
- If a branch already has carefully separated commits worth keeping (for example fonts / cursor / home), use **Rebase and merge** instead, so each one lands on `dev` separately.
- Delete the branch after merging.

### `dev` → `main` (a release)

- **Title:** `release: v2.0.0` (or the version being shipped).
- **Description:** a short changelog grouped by type (Features, Fixes, Style, Performance). GitHub's "Generate release notes" button can draft this.
- **Merge method:** **Create a merge commit.** Do **not** squash a `dev → main` merge: squashing makes `main` and `dev` look different to git, and the next release would show old changes again as conflicts.
- After merging, bring `dev` level with `main` so both start the next cycle from the same point:
  ```powershell
  git switch dev
  git pull
  git merge origin/main
  git push
  ```

---

## Releases and versions

Releases use [Semantic Versioning](https://semver.org/) tags in the form `vMAJOR.MINOR.PATCH`. For a website the meaning is:

| Part  | Bump when…                                                           | Example                                    |
| ----- | -------------------------------------------------------------------- | ------------------------------------------ |
| MAJOR | The site is redesigned, or URLs / structure change in a breaking way | `v1.x` → `v2.0.0` (new home + `/galaksi/`) |
| MINOR | A new feature or section ships                                       | `v2.1.0` (contact form goes live)          |
| PATCH | Only fixes and small polish                                          | `v2.1.1` (hover fix)                       |

To release:

1. Merge the `dev → main` pull request (see above). The deploy starts automatically.
2. Check the live site once the "Siteyi yayınla" workflow is green.
3. Tag the merge commit on `main` and push the tag:
   ```powershell
   git switch main
   git pull
   git tag -a v2.0.0 -m "v2.0.0: new home page, galaxy moved to /galaksi"
   git push origin v2.0.0
   ```
4. On GitHub: **Releases → Draft a new release**, choose the tag, click **Generate release notes**, edit if needed, and publish.

The git tag is the source of truth for the version. The `version` field in `package.json` can be updated to match in the release commit, but nothing depends on it.

---

## Hotfixes

When something is broken **on the live site** and `dev` has unfinished work that should not ship yet:

1. Branch from `main`, not `dev`:
   ```powershell
   git switch main
   git pull
   git switch -c fix/broken-contact-endpoint
   ```
2. Fix, commit (`fix(contact): …`), push, and open a pull request **into `main`**.
3. Merge it, check the live site, and tag a patch version (`v2.1.1`).
4. Bring the fix into `dev` so it is not lost or reintroduced:
   ```powershell
   git switch dev
   git pull
   git merge origin/main
   git push
   ```

If `dev` has nothing unreleased, it is simpler to do the fix as a normal branch from `dev` and release `dev → main`.

---

## Working with an AI assistant

Much of this site is built together with an AI assistant (Claude). The assistant writes changes directly into my local working folder; **I review, commit and push.** The assistant never commits, pushes or merges. This has a few consequences:

- **One work branch at a time.** A folder has exactly one branch checked out. If two pieces of work happen at the same time, both land in the same folder on the same branch and get mixed up. So: finish a piece of work, commit it, merge it into `dev`, then start the next branch.
- **Check which branch is checked out before asking for changes.** The branch name is in VS Code's bottom-left corner. Changes are written to whatever branch is active.
- **If several things did end up mixed** in the working folder, split them into separate commits when staging (one commit per idea), rather than one large "update" commit.
- **The working folder is the source of truth.** Any edit, by hand or by the assistant, starts from the current file in the folder, never from an older copy or backup. Writing an older copy over a newer file has broken the galaxy before.
- **Review every AI change like a pull request from a colleague:** read the diff in VS Code before staging, run the site, look at it on a phone-sized and a wide screen, in day and night mode, in Turkish and English.
- **Generated files are not edited by hand** (for example `src/data/real-sky.ts`, produced by `scripts/make-real-sky.mjs`). Change the generator and run it again.

---

## Secrets and configuration

**Rule: no secret ever goes into the repository.** The repository is public, and git history is permanent. A key committed once and deleted later is still in the history and must be considered leaked.

`.gitignore` already keeps these out: `.env`, `.env.*` (except `.env.example`), `.dev.vars`, `.dev.vars.*` (except `.dev.vars.example`), `.wrangler/`, `.claude/`, `.vscode/`.

Where each kind of value lives:

| Value                                           | Kind                 | Where it lives                                                                   |
| ----------------------------------------------- | -------------------- | -------------------------------------------------------------------------------- |
| `PUBLIC_CONTACT_ENDPOINT`                       | Public (in the page) | GitHub → Settings → Secrets and variables → Actions → **Variables**              |
| `PUBLIC_TURNSTILE_SITE_KEY`                     | Public (in the page) | Same, **Variables**                                                              |
| `TURNSTILE_SECRET`, `RESEND_API_KEY`, `MAIL_TO` | Secret               | **Cloudflare**, as Worker secrets: `npx wrangler secret put <NAME>` in `worker/` |
| `ALLOWED_ORIGINS`, `MAIL_FROM`, `DAILY_CAP`     | Public config        | `worker/wrangler.jsonc` (`vars`)                                                 |
| Local development values                        | Local only           | `.env` (site) and `worker/.dev.vars` (worker), never committed                   |

Anything starting with `PUBLIC_` ends up in the built HTML and is visible to every visitor. That is fine for a site key or an endpoint URL, and never fine for an API key or password. If a value would be harmful in a stranger's hands, it is a secret and belongs in Cloudflare.

Templates show what to set without holding real secrets: `.env.example` for the site and `worker/.dev.vars.example` for the worker. Copy them to `.env` / `.dev.vars` and fill them in locally.

**If a secret is ever committed:** rotate it immediately (create a new key in Resend / Cloudflare and set it with `wrangler secret put`), then remove it from the code. Deleting the file alone is not enough.

---

## Deployment

The site is static (Astro) and hosted on **GitHub Pages**. `.github/workflows/deploy.yml` ("Siteyi yayınla") builds `dist/` and publishes it. It runs:

- on every push to **`main`** (so merging `dev → main` deploys),
- when the `learning-sky` repository sends a `learning-sky-updated` event (a new post was published),
- every day at 03:17 UTC as a fallback, in case an event was missed,
- manually, from the Actions tab (**Run workflow**).

**Pushing to `dev` or a work branch never deploys.** `dev` can be broken for a while without anyone seeing it, which is what it is for. Scheduled and dispatched runs always build `main`.

The build receives `PUBLIC_CONTACT_ENDPOINT` and `PUBLIC_TURNSTILE_SITE_KEY` from the repository's Actions variables. If either is empty, the contact form is simply not shown.

The contact form's server is a **Cloudflare Worker** in `worker/` (Turnstile check, rate limits, sending mail through Resend). It is **not** deployed by GitHub Actions. It is deployed from my own machine:

```powershell
cd worker
npx wrangler deploy
```

Worker changes therefore go live when deployed with `wrangler`, independently of the site. Deploy the worker _after_ its code is merged, so the live worker always matches a commit in the repository. To watch live requests when debugging: `npx wrangler tail`.

---

## Where the posts come from

Posts are **not** written in this repository. They live in the separate [`learning-sky`](https://github.com/zehrabetulcuhadar/learning-sky) repository, and `src/data/sky.ts` reads them at build time (from a sibling `../learning-sky` folder when it exists locally, otherwise from GitHub).

Publishing a post means pushing it to `learning-sky`. A bot there commits generated files (sky images, topic pages) and then triggers this site's deploy workflow, so the post appears without any change here. Because the bot commits to `learning-sky`, **always pull before working in that repository**. This repository has no bot commits.

Never add or edit post content in this repository.

---

## Before you commit

A short checklist. The rule behind it: fixing one thing must not break another.

- [ ] `npm run build` finishes without errors.
- [ ] `npm run format:check` passes (or run `npm run format`).
- [ ] The changed page works at phone width (~360 px) and on a wide screen.
- [ ] Day and night mode both look right.
- [ ] Turkish (`/`) and English (`/en/`) both look right.
- [ ] If the galaxy was touched: open `/galaksi/` and check that planet characters load (not plain spheres) and the intro plays.
- [ ] The rest of the site still works: home, galaxy, a post page, the post list, 404.
- [ ] `git status` shows no `.env`, `.dev.vars`, `dist/` or other files that should not be committed.
- [ ] The commit contains one idea and has a Conventional Commit message.

---

## Command cheat sheet

```powershell
# where am I, what changed
git status
git branch                      # local branches, * = current
git log --oneline --graph -15   # recent history

# start work
git switch dev
git pull
git switch -c feat/my-change

# save work
git add <files>                 # or stage in VS Code
git commit -m "feat(home): add my change"
git push -u origin feat/my-change     # first push of the branch
git push                               # later pushes

# after the PR is merged
git switch dev
git pull
git branch -d feat/my-change

# keep a long-running branch up to date with dev
git switch feat/my-change
git merge dev

# undo the last commit but keep the changes (not pushed yet)
git reset --soft HEAD~1

# undo a commit that is already pushed (creates a new commit)
git revert <commit-sha>

# release
git switch main
git pull
git tag -a v2.1.0 -m "v2.1.0: contact form"
git push origin v2.1.0
```

Things not to do: `git push --force` on `main` or `dev`, committing directly on `main`, working on two branches in the same folder at once, and `git add .` without looking at `git status` first.
