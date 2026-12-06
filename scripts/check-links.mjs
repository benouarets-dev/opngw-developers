#!/usr/bin/env node
// Cheap link check of the static export: every internal href/src in the HTML files must resolve
// to a file of the export (and every #anchor on another page to an id there). Exits 1 otherwise.
import fs from "node:fs"
import path from "node:path"

const root = path.resolve(process.argv[2] ?? "out")
if (!fs.existsSync(root)) {
  console.error(`check-links: ${root} does not exist; run the build first`)
  process.exit(2)
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    return e.isDirectory() ? walk(p) : [p]
  })
}

const files = walk(root)
const htmlFiles = files.filter((f) => f.endsWith(".html"))
const ids = new Map()

/** File of the export that serves `pathname`: the file, `<path>.html` or `<path>/index.html`, as the assets-only Worker does (html_handling auto-trailing-slash). */
function resolve(pathname) {
  const clean = decodeURIComponent(pathname).replace(/\/+$/, "") || "/"
  const candidates =
    clean === "/"
      ? ["index.html"]
      : [
          clean.slice(1),
          `${clean.slice(1)}.html`,
          `${clean.slice(1)}/index.html`,
        ]
  for (const c of candidates) {
    const p = path.join(root, c)
    if (fs.existsSync(p) && fs.statSync(p).isFile()) return p
  }
  return undefined
}

function idsOf(file) {
  if (!ids.has(file)) {
    const html = fs.readFileSync(file, "utf8")
    ids.set(
      file,
      new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))
    )
  }
  return ids.get(file)
}

const broken = []
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8")
  for (const m of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const raw = m[1].replace(/&amp;/g, "&")
    if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) continue
    if (raw.startsWith("#")) {
      const id = decodeURIComponent(raw.slice(1))
      if (id && id !== "content" && !idsOf(file).has(id))
        broken.push([file, raw])
      continue
    }
    if (!raw.startsWith("/")) continue
    const [pathAndQuery, hash] = raw.split("#")
    const target = resolve(pathAndQuery.split("?")[0])
    if (!target) broken.push([file, raw])
    else if (
      hash &&
      target.endsWith(".html") &&
      !idsOf(target).has(decodeURIComponent(hash))
    ) {
      broken.push([file, raw])
    }
  }
}

if (broken.length) {
  for (const [file, href] of broken)
    console.error(`${path.relative(root, file)}: ${href}`)
  console.error(
    `check-links: ${broken.length} broken link(s) in ${htmlFiles.length} pages`
  )
  process.exit(1)
}
console.log(
  `check-links: ${htmlFiles.length} pages, all internal links resolve`
)
