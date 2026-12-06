# opngw-developers

The websites [developers.opngw.com](https://developers.opngw.com), the documentation of
[opngw](https://github.com/benouarets-dev/opngw) rendered from the Markdown content repository
[opngw-docs](https://github.com/benouarets-dev/opngw-docs), and
[strata.opngw.com](https://strata.opngw.com), the documentation of the ORM
[Strata](https://github.com/benouarets-dev/opngw-strata) rendered from that repository's `docs/`
folder. This repository holds only the site engine; every page, sidebar and the area list come
from the content (the README of opngw-docs is the content contract, for both sites).

## Sites

One build serves one site, chosen with `OPNGW_SITE` at build time (default `developers`). Everything
that differs lives in [`lib/site.ts`](lib/site.ts): name and wordmark, title, description, base URL
(sitemap, Open Graph), the GitHub repository for the header button and "Edit this page" links, the
links to the sibling site in the header and on the home page, and the footer.

| `OPNGW_SITE` | Host | Content | Default `OPNGW_DOCS_DIR` |
| --- | --- | --- | --- |
| `developers` | developers.opngw.com | `benouarets-dev/opngw-docs`, repository root | `../opngw-docs` |
| `strata` | strata.opngw.com | `benouarets-dev/opngw-strata`, folder `docs/` | `../opngw-strata/docs` |

Next.js 16 (App Router) on [OpenNext for Cloudflare](https://opennext.js.org/cloudflare), running
as an opngw isolate in workerd; Tailwind 4, shadcn/ui (`base-nova`) with the look of ui.opngw.com,
Geist, next-themes. Markdown goes through unified on the server when a page is first requested:
remark-gfm, callouts, code tabs, rewritten links, rehype-slug + autolink headings, Shiki
(github-light/dark, JavaScript regex engine).

## Develop

```sh
git clone https://github.com/benouarets-dev/opngw-docs ../opngw-docs   # once, next to this repo
pnpm install
pnpm dev                 # http://localhost:3011, reads ../opngw-docs on every request
scripts/check.sh         # all gates (below)
```

Edits in `../opngw-docs` show on reload in dev; nothing is cached across requests there. Images of
the content are copied to `public/assets/` when the dev server starts (restart it for new ones).

strata.opngw.com runs next to it on its own port and its own dist directory (`.next-strata`), so
the developers dev server on :3011 is never touched:

```sh
git clone https://github.com/benouarets-dev/opngw-strata ../opngw-strata   # once
pnpm dev:strata          # http://localhost:3012 from ../opngw-strata/docs (PORT, OPNGW_DOCS_DIR)
OPNGW_SITE=strata scripts/check.sh   # gates for the strata build (into .next-check-strata)
```

| Variable | Default | Meaning |
| --- | --- | --- |
| `OPNGW_SITE` | `developers` | Site to build: `developers` or `strata` (`lib/site.ts`) |
| `OPNGW_DOCS_DIR` | per site | Content directory (relative to this repo or absolute) |
| `OPNGW_DOCS_REF` | `main` | Ref `scripts/fetch-docs.sh` clones (branch, tag or SHA) |
| `OPNGW_DOCS_REPO` | per site | Clone URL for `fetch-docs.sh` (opngw-docs or opngw-strata) |
| `OPNGW_DOCS_SUBDIR` | per site | Content folder inside the cloned repository (none or `docs`) |
| `OPNGW_DOCS_LENIENT` | unset | `1`: content errors (missing `toc.yml` targets, bad front matter) only warn in builds |
| `NEXT_DIST_DIR` | unset | Dev server dist directory instead of `.next` (`scripts/dev-strata.sh`); OpenNext builds use `.next` |

## Screenshots

The console screenshots of opngw-docs come from the composed blocks of ui.opngw.com (the real
console UI with mock data; signed-in console pages are never captured). The list is data in
[`scripts/screenshots.json`](scripts/screenshots.json): name, area, block URL, a selector or clip
to crop to, optionally a viewport; entries with `pending` have no block yet.

```sh
# opngw-ui dev server on http://localhost:3010 (SCREENSHOTS_BASE overrides it), Google Chrome installed
pnpm screenshots                    # every shot, light and dark, 1440×900 at 2x
pnpm screenshots traffic-log        # only these names
```

Files go to `$OPNGW_DOCS_DIR/assets/screenshots/<area>/<name>-{light,dark}.webp`; commit them in
opngw-docs. `PLAYWRIGHT_CHANNEL=chromium` uses Playwright's own Chromium instead of Chrome.

## Build

```sh
pnpm build:worker        # content bundle + next build + OpenNext worker in .open-next/
pnpm preview             # the worker in workerd (wrangler dev) on http://localhost:8787
pnpm check-links         # renders every page of the running worker, checks links and anchors

OPNGW_SITE=strata OPNGW_DOCS_DIR=../opngw-strata/docs pnpm build:worker   # strata.opngw.com
OPNGW_SITE=strata scripts/fetch-docs.sh                                    # or clone opngw-strata's docs/ to .docs
```

`pnpm build:worker` runs `opennextjs-cloudflare build`, which runs the package's `build` script:
[`scripts/bundle-content.mjs`](scripts/bundle-content.mjs) first, then `next build`. The worker has
no filesystem with the content, so the content is bundled at build time:

| Generated (ignored by git) | What it is |
| --- | --- |
| `lib/generated/content.json` | Snapshot of the content (Markdown, `toc.yml`, directories, image sizes; about 1 MiB for opngw-docs), imported by `lib/content.ts` in production builds |
| `public/assets/` | The images of the content's `assets/` folder, served as static assets at `/assets/…` |
| `public/_redirects` | The site's redirects from `sites/<site>/_redirects` (developers only) |

`.open-next/worker.js` is the worker and `.open-next/assets/` the static assets: `_next/static`
(JavaScript, CSS, fonts), `public/` and the content images. No page is in the assets: every page,
`search.json`, `sitemap.xml` and `robots.txt` renders on demand in the worker on its first request
and lands in OpenNext's incremental cache, a KV namespace (`open-next.config.ts`, binding
`NEXT_INC_CACHE_KV`). Its keys carry the build id, so a new deployment starts with an empty cache
and a cached page never needs revalidation (no queue, no tag cache). Pages are still prerendered
during `next build`, which keeps content errors build errors; OpenNext's prerendered output is
not uploaded anywhere (opngw has no cache populate step).

In a production build a content error fails the build: a `toc.yml` entry pointing to a missing
page, an area folder that doesn't exist, a page without front matter, a diagram that does not
render. In dev they are warnings.

### Checks

`scripts/check.sh` runs `pnpm install --frozen-lockfile`, the content bundle, prettier, eslint,
`tsc --noEmit`, `pnpm build:worker` against `../opngw-docs`, the opngw pack of the worker (the
Dockerfile's step; it fails when a rendered page ends up among the assets or `_redirects` is wrong
for the site and prints the worker and assets sizes), then starts the worker with `wrangler dev`
(workerd) and checks `/healthz`, the home page headers, the 404 page, `search.json`,
`robots.txt` and the `/operators` redirect (developers only), renders every page of the sitemap
with the link check (every internal `href`/`src` answers 200, `#anchors` exist), runs
`gitleaks git` and removes `.open-next/` and `.wrangler/`. It writes `.next/`: don't run it next
to `pnpm dev` in the same checkout.

## Content pipeline

- **Areas and sidebars**: the root `toc.yml` lists the areas (header tabs, home page cards); each
  area's `toc.yml` becomes its sidebar: top-level pages under the area name, each group (and nested
  group) as its own labelled section. Previous/next follow the sidebar order within the area.
- **Routes**: a file's path without `.md`; `index.md` is its folder (`developers/index.md` →
  `/developers`). Pages that are in no `toc.yml` still render but aren't in a sidebar.
- **Front matter**: `title` (H1), `description` (lead, meta, search), `updated` (last updated),
  `audience` (badges), `tags` (meta keywords).
- **Links**: relative `.md` links (with `#anchor`) become site routes; relative links to other
  files of the content repo point to GitHub; absolute links pass through unchanged.
- **Code**: a fence's language picks the Shiki grammar (`sh` = bash; unknown ones render plain).
  Info string options:
  - `title="opngw.yaml"`: file name in the block's header.
  - `tab="Label"`: adjacent blocks that all carry `tab=` become one tab group. When every label
    names a language (TypeScript, Go, Python, Rust, …) the group is a language group.
  - `example`: adjacent blocks flagged `example` (```` ```ts example ````, ```` ```go example ````)
    are one example in several languages and render as language tabs labelled by the block's
    language (`ts` → TypeScript, `go` → Go, `py` → Python, `rs` → Rust). The reader's language is
    shared by every language group on every page (and both sites) and remembered, like the package
    manager. Write every example in every language the product supports.
  - `sh npm` (also `bash npm`, `shell npm`): npm-style commands, one per line, render as
    **pnpm | npm | yarn | bun** tabs; the reader's choice is remembered site-wide. Converted:
    `npm install <pkg>` / `npm i` / `pnpm add` / `yarn add` / `bun add` (with `-D`, `-g`),
    a bare `npm install`, `npx <cmd>` (pnpm dlx / npx / yarn dlx / bunx), `npm run <script>
    [-- args]`, `npm create|init <x>`, `npm uninstall <pkg>`. Blank lines, `#` comments and any
    other line appear unchanged in every tab. Don't combine with `tab=` or `title=`.

    ````md
    ```sh npm
    npm install @opngw/sdk
    ```
    ````
- **Diagrams**: ```` ```mermaid title="…" alt="…" ```` blocks become inline SVG on the server
  ([beautiful-mermaid](https://github.com/lukilabs/beautiful-mermaid): pure TypeScript, no browser,
  no client JavaScript; `lib/mermaid.ts`). Every color is a CSS variable of the site tokens, so one
  SVG follows the light and dark theme. The figure shows `title` and `alt` as caption (the SVG's
  accessible name and description), scrolls sideways on narrow screens and opens full size in a
  dialog. A diagram that fails to render fails the production build; in dev it shows the error.
- **Images**: files of the content repository's `assets/` folder are served at `/assets/…`
  (copied to `public/assets/` by `scripts/bundle-content.mjs`, unoptimized). A paragraph with only an image becomes
  a figure with the image title as caption; a `-light` image with a `-dark` sibling shows the one
  matching the theme.
- **Callouts**: GitHub syntax `> [!NOTE]`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`.
- **Search**: `search.json` is a MiniSearch index of page titles, descriptions and h2/h3 headings,
  rendered on demand like the pages (headings only, no highlighting) and loaded on the first ⌘K.

## CI and deployment

`.github/workflows/deploy.yml` checks the site (format, lint, typecheck, `pnpm build:worker` with
opngw-docs cloned by `scripts/fetch-docs.sh`, the link check against the worker in `wrangler dev`) and deploys both sites with
[benouarets-dev/opngw-action](https://github.com/benouarets-dev/opngw-action) over GitHub OIDC; no
opngw token is stored. It builds two images, pushes them to GHCR and deploys them by digest:
`web` (developers.opngw.com, `ghcr.io/benouarets-dev/opngw-developers`, content from opngw-docs)
and `strata` (strata.opngw.com, `ghcr.io/benouarets-dev/opngw-strata-docs`, content from
opngw-strata's `docs/`).

| Trigger | What happens |
| --- | --- |
| push to `main`, by hand (`docs_ref`, `strata_ref`) | check, build, deploy `production` |
| `repository_dispatch` `docs-updated` (opngw-docs) | the same with opngw-docs at `client_payload.sha` |
| `repository_dispatch` `strata-docs-updated` (opngw-strata, `docs/` changed) | the same with opngw-strata at `client_payload.sha` |
| pull request | check, both images as the pull request's preview, comment with the address |
| pull request closed | the preview is removed |

Setup:

| Name | Where | Purpose |
| --- | --- | --- |
| `OPNGW_APPLICATION` | variable | Id of the application on opngw; without it only the check runs |
| `OPNGW_SERVER` | variable | Console origin (default `https://app.opngw.com`) |
| trust rules | console, application › Settings › Deploy from GitHub Actions | `repo:benouarets-dev/opngw-developers:ref:refs/heads/main` (environment `production`) and `repo:benouarets-dev/opngw-developers:pull_request` |
| packages | GHCR | `opngw-developers` and `opngw-strata-docs` public, so opngw's runners can pull them |
| `DEVELOPERS_DISPATCH_TOKEN` | secret in opngw-docs and opngw-strata | fine-grained token with "Contents: read and write" on this repository, for their `repository_dispatch` |

Previews need an environment with `pull_requests: true` in `opngw.yaml`; until then the action
warns on pull requests and deploys nothing.

## Hosting on opngw

Both sites run on opngw as isolates: Next.js through OpenNext for Cloudflare in workerd, with no
container and no web server configuration.

```sh
docker build --build-context docs=../opngw-docs -t opngw-developers .   # local content
docker build --build-arg DOCS_REF=main -t opngw-developers .           # cloned content

docker build --build-arg SITE=strata --build-context docs=../opngw-strata/docs -t opngw-strata-docs .
docker build --build-arg SITE=strata -t opngw-strata-docs .            # clones opngw-strata, docs/
```

Build args: `SITE` (`developers` | `strata`), `DOCS_REF` (default `main`), `DOCS_REPO` (empty: the
site's repository), `DOCS_SUBDIR` (unset: the site's folder, `docs` for strata). They carry no
`OPNGW_` prefix because opngw manifests reserve it. A `docs` build context is used when it holds a
`toc.yml` at its root, or at `DOCS_SUBDIR` (a repository root with `--build-arg DOCS_SUBDIR=docs`).

The image is only a carrier (`FROM scratch`, nothing runs in it): after `pnpm build:worker`,
[`scripts/opngw-pack.mjs`](scripts/opngw-pack.mjs) (the pack step of opngw's `wrangler` preset,
vendored unchanged) runs Wrangler's dry-run deploy with [`wrangler.jsonc`](wrangler.jsonc), which
bundles `.open-next/worker.js` into `/worker` (main module `index.js`), and writes
`.open-next/assets` to `/opngw/assets` with its manifest `/opngw/assets.json` (binding `ASSETS`).
opngw's runner copies both out of the image, serves the assets before the worker and runs the
worker for everything else:

| Behaviour | Where |
| --- | --- |
| Pages render on demand and are cached per build in the KV namespace `next-cache` | `open-next.config.ts`, `resources` in `opngw.yaml` |
| Unknown paths get the 404 page with status 404 | `app/not-found.tsx`, rendered by the worker |
| `/_next/static/*` cached as immutable; `X-Content-Type-Options` and `Referrer-Policy` on assets | [`public/_headers`](public/_headers) |
| `X-Content-Type-Options` and `Referrer-Policy` on rendered pages | `headers()` in [`next.config.ts`](next.config.ts) |
| `/operators/*` redirects to `/self-hosting/*` (301), developers.opngw.com only | [`sites/developers/_redirects`](sites/developers/_redirects), copied to `public/_redirects` at build time |
| `/healthz` answers `ok` (plain text, not cached) | [`public/healthz`](public/healthz) and `public/_headers` |

To run a build locally, use `pnpm build:worker && pnpm preview` (see [Build](#build)).

`opngw.yaml` is the application manifest for hosting both sites on opngw: two public `isolate`
components (`nodejs_compat`, 128 MiB) built from the same Dockerfile, sharing the KV namespace
`next-cache` (binding `NEXT_INC_CACHE_KV`; the build ids keep their keys apart) and the Images
resource `images` (binding `IMAGES`, for OpenNext's `/_next/image`; the site itself uses plain
`<img>`), `web` (route `developers.opngw.com`) and `strata`
(`build.args` `SITE: strata` and the opngw-strata repository, route `strata.opngw.com`), with the
same rate limit. An isolate has no health check of its own: the runner watches the isolate host,
and `/healthz` stays as a static file for external probes. Check the manifest with
`opngw app validate`. Nothing here creates DNS records.

The deploy workflow builds both images in GitHub Actions with the content pinned to the
dispatching commit and deploys them by digest, so a content update always builds fresh content.
A deployment that opngw builds itself from the connected repository works too, but BuildKit's
cache keeps the content of an earlier build of the same commit of this repository.

## License

AGPL-3.0-only, see [LICENSE](LICENSE). The documentation content (opngw-docs) is CC BY 4.0.
