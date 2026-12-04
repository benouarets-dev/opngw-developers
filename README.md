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

Next.js 16 (App Router, static export), Tailwind 4, shadcn/ui (`base-nova`) with the look of
ui.opngw.com, Geist, next-themes. Markdown goes through unified at build time: remark-gfm,
callouts, code tabs, rewritten links, rehype-slug + autolink headings, Shiki (github-light/dark).

## Develop

```sh
git clone https://github.com/benouarets-dev/opngw-docs ../opngw-docs   # once, next to this repo
pnpm install
pnpm dev                 # http://localhost:3011, reads ../opngw-docs on every request
scripts/check.sh         # all gates (below)
```

Edits in `../opngw-docs` show on reload in dev; nothing is cached across requests there.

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
| `NEXT_DIST_DIR` | unset | Build into this directory instead of `.next`/`out` (used by `check.sh`) |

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
pnpm build               # static export to out/ from $OPNGW_DOCS_DIR
node scripts/check-links.mjs out

OPNGW_SITE=strata OPNGW_DOCS_DIR=../opngw-strata/docs pnpm build   # strata.opngw.com
OPNGW_SITE=strata scripts/fetch-docs.sh                             # or clone opngw-strata's docs/ to .docs
```

`out/` is plain files: `/developers/cli` is `developers/cli.html`, the search index is
`search.json`, the 404 page `404.html`, plus `sitemap.xml` and `robots.txt`. Any static server works with `try_files $uri $uri.html`.

In a production build a content error fails the build: a `toc.yml` entry pointing to a missing
page, an area folder that doesn't exist, a page without front matter. In dev they are warnings.

### Checks

`scripts/check.sh` runs `pnpm install --frozen-lockfile`, prettier, eslint, `tsc --noEmit`, a full
static build against `../opngw-docs` into `.next-check/` (so a running `pnpm dev` keeps working),
the link check of that export (every internal `href`/`src`, including `#anchors` on other pages,
must resolve) and `gitleaks git`, then removes `.next-check/`.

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
- **Diagrams**: ```` ```mermaid title="…" alt="…" ```` blocks become inline SVG at build time
  ([beautiful-mermaid](https://github.com/lukilabs/beautiful-mermaid): pure TypeScript, no browser,
  no client JavaScript; `lib/mermaid.ts`). Every color is a CSS variable of the site tokens, so one
  SVG follows the light and dark theme. The figure shows `title` and `alt` as caption (the SVG's
  accessible name and description), scrolls sideways on narrow screens and opens full size in a
  dialog. A diagram that fails to render fails the production build; in dev it shows the error.
- **Images**: files of the content repository's `assets/` folder are served at `/assets/…`
  (`app/assets/[...path]/route.ts`, written into the export). A paragraph with only an image becomes
  a figure with the image title as caption; a `-light` image with a `-dark` sibling shows the one
  matching the theme.
- **Callouts**: GitHub syntax `> [!NOTE]`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`.
- **Search**: `search.json` is a MiniSearch index of page titles, descriptions and h2/h3 headings,
  built with the site and loaded on the first ⌘K.
- Images are not copied from the content repository yet; use absolute URLs.

## CI and deployment

`.github/workflows/build.yml` runs on pushes to `main`, by hand (`workflow_dispatch`, optional
`docs_ref`) and on `repository_dispatch` of type `docs-updated`, which opngw-docs sends after each
push to its `main` with `client_payload: { ref, sha }` (the SHA wins, so the build is exactly that
commit). The `build` job clones opngw-docs with `scripts/fetch-docs.sh`, runs format, lint,
typecheck, `pnpm build` and the link check, and uploads `out/` as the `site` artifact.

The `deploy` job (only on `main`) is skipped unless configured:

| Name | Kind | Purpose |
| --- | --- | --- |
| `PUBLISH_IMAGE` | variable | `true`: build the Docker image and push it to `ghcr.io/<owner>/opngw-developers` |
| `OPNGW_URL` | secret | Console URL of the opngw installation that hosts the site |
| `OPNGW_TOKEN` | secret | Management token (`opngw_pat_…`) with `config:deploy` for the application |
| `OPNGW_APP` | variable | Application name or id on opngw (default `opngw-developers`) |

With `OPNGW_URL` and `OPNGW_TOKEN` the job also pushes the image and deploys it by digest:
`opngw app deploy <app> --environment production --image web=ghcr.io/…@sha256:… --wait`.
The image must be pullable by the runners (public package or registry credentials on opngw).
opngw-docs needs a token that may dispatch to this repository (its own secret, see its README).

The workflow builds and deploys developers.opngw.com (`web`) only. strata.opngw.com (`strata`) is
built by opngw from `opngw.yaml` with its build args; a rebuild on pushes to opngw-strata's `docs/`
needs the same `repository_dispatch` from that repository and a strata job here (not yet wired).

## Container and hosting on opngw

```sh
docker build --build-context docs=../opngw-docs -t opngw-developers .   # local content
docker build --build-arg DOCS_REF=main -t opngw-developers .           # cloned content
docker run --rm -p 8080:8080 opngw-developers

docker build --build-arg SITE=strata --build-context docs=../opngw-strata/docs -t opngw-strata-docs .
docker build --build-arg SITE=strata -t opngw-strata-docs .            # clones opngw-strata, docs/
```

Build args: `SITE` (`developers` | `strata`), `DOCS_REF` (default `main`), `DOCS_REPO` (empty: the
site's repository), `DOCS_SUBDIR` (unset: the site's folder, `docs` for strata). They carry no
`OPNGW_` prefix because opngw manifests reserve it. A `docs` build context is used when it holds a
`toc.yml` at its root, or at `DOCS_SUBDIR` (a repository root with `--build-arg DOCS_SUBDIR=docs`).

The image is nginx-unprivileged on port 8080 serving `out/` (`/healthz` answers `ok`).
`opngw.yaml` is the application manifest for hosting both sites on opngw: two public `application`
components built from the same Dockerfile, `web` (route `developers.opngw.com`) and `strata`
(`build.args` `SITE: strata` and the opngw-strata repository, route `strata.opngw.com`), with the
same health check and rate limit; check it with `opngw app validate`. Nothing here creates DNS
records.

## License

AGPL-3.0-only, see [LICENSE](LICENSE). The documentation content (opngw-docs) is CC BY 4.0.
