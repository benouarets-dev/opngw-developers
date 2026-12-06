#!/usr/bin/env node
// Bundles the content of the site's build (OPNGW_SITE, OPNGW_DOCS_DIR; see lib/site.ts) before
// `next build` and `next dev`, because the site renders in workerd, where the content directory
// does not exist:
//
//   lib/generated/content.json   the snapshot of the content (lib/content-snapshot.mjs), imported
//                                by lib/content.ts in production builds
//   public/assets/               the images of the content's assets/ folder, served as static
//                                assets at /assets/… (next to the JavaScript and CSS)
//   public/_redirects            the site's redirects (sites/<site>/_redirects), none without one
//
// All three are generated and ignored by git. `--dev` (pnpm dev, scripts/dev-strata.sh) keeps the
// images already in public/assets, so the dev servers of both sites can run side by side.
import fs from "node:fs"
import path from "node:path"

import { snapshot } from "../lib/content-snapshot.mjs"

const ROOT = path.resolve(import.meta.dirname, "..")
const SITE = process.env.OPNGW_SITE || "developers"
const DEFAULT_DIRS = {
  developers: ["../opngw-docs"],
  strata: ["../opngw-strata/docs"],
}
if (!(SITE in DEFAULT_DIRS)) {
  console.error(
    `bundle-content: unknown OPNGW_SITE=${SITE} (developers or strata)`
  )
  process.exit(2)
}
const dir = path.resolve(
  ROOT,
  process.env.OPNGW_DOCS_DIR ||
    DEFAULT_DIRS[SITE].find((d) => fs.existsSync(path.resolve(ROOT, d))) ||
    DEFAULT_DIRS[SITE][0]
)
if (!fs.existsSync(path.join(dir, "toc.yml"))) {
  console.error(`bundle-content: ${dir} has no toc.yml (set OPNGW_DOCS_DIR)`)
  process.exit(2)
}

const content = snapshot(dir)
const out = path.join(ROOT, "lib", "generated", "content.json")
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, JSON.stringify({ site: SITE, ...content }))

// Images only, as before: other files of assets/ are not part of the site.
const IMAGE = /\.(webp|png|jpe?g|svg|gif)$/i
const publicAssets = path.join(ROOT, "public", "assets")
if (!process.argv.includes("--dev"))
  fs.rmSync(publicAssets, { recursive: true, force: true })
let images = 0
for (const rel of Object.keys(content.assets)) {
  if (!IMAGE.test(rel)) continue
  const target = path.join(ROOT, "public", rel)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.copyFileSync(path.join(dir, rel), target)
  images++
}

const redirects = path.join(ROOT, "sites", SITE, "_redirects")
const publicRedirects = path.join(ROOT, "public", "_redirects")
if (fs.existsSync(redirects)) fs.copyFileSync(redirects, publicRedirects)
else fs.rmSync(publicRedirects, { force: true })

const bytes = fs.statSync(out).size
console.log(
  `bundle-content: ${SITE} from ${path.relative(ROOT, dir) || "."}: ` +
    `${Object.keys(content.files).length} files (${(bytes / 1024).toFixed(0)} KiB), ` +
    `${images} images, redirects ${fs.existsSync(publicRedirects) ? "yes" : "none"}`
)
