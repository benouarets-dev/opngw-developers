#!/usr/bin/env node
// Link check of the running site (the worker under `wrangler dev`, see scripts/check.sh): renders
// every page of /sitemap.xml and checks that every internal href/src answers 200 and that every
// #anchor exists on its page. Exits 1 otherwise. Rendering every page is also the gate for what a
// production build no longer renders ahead of time (diagrams, images, code).
//
//   node scripts/check-links.mjs http://localhost:8787
const base = new URL(process.argv[2] ?? "http://localhost:8787")
const CONCURRENCY = 6

const pages = new Map() // pathname → Promise<{ status, html }>
const others = new Map() // pathname → Promise<status>

function get(pathname) {
  if (!pages.has(pathname)) {
    pages.set(
      pathname,
      fetch(new URL(pathname, base), { redirect: "manual" }).then(
        async (res) => ({
          status: res.status,
          html: (res.headers.get("content-type") ?? "").includes("text/html")
            ? await res.text()
            : (await res.arrayBuffer(), ""),
        })
      )
    )
  }
  return pages.get(pathname)
}

function status(pathname) {
  if (pages.has(pathname)) return pages.get(pathname).then((p) => p.status)
  if (!others.has(pathname)) {
    others.set(
      pathname,
      fetch(new URL(pathname, base), { redirect: "manual" }).then(
        async (res) => (await res.arrayBuffer(), res.status)
      )
    )
  }
  return others.get(pathname)
}

const idsOf = (html) =>
  new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]))

async function pool(items, worker) {
  let next = 0
  const run = async () => {
    while (next < items.length) await worker(items[next++])
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, run))
}

const sitemap = await fetch(new URL("/sitemap.xml", base)).then((r) => {
  if (!r.ok) throw new Error(`check-links: /sitemap.xml answered ${r.status}`)
  return r.text()
})
const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (m) => new URL(m[1]).pathname
)

const broken = []
await pool(routes, async (route) => {
  const page = await get(route)
  if (page.status !== 200) {
    broken.push([route, `the page answered ${page.status}`])
    return
  }
  const ids = idsOf(page.html)
  for (const m of page.html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const raw = m[1].replace(/&amp;/g, "&")
    if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) continue
    if (raw.startsWith("#")) {
      const id = decodeURIComponent(raw.slice(1))
      if (id && id !== "content" && !ids.has(id)) broken.push([route, raw])
      continue
    }
    if (!raw.startsWith("/")) continue
    const [pathAndQuery, hash] = raw.split("#")
    const target = pathAndQuery.split("?")[0] || "/"
    if (hash) {
      const other = await get(target)
      if (other.status !== 200) broken.push([route, `${raw} (${other.status})`])
      else if (!idsOf(other.html).has(decodeURIComponent(hash)))
        broken.push([route, raw])
    } else {
      const code = await status(target)
      if (code !== 200) broken.push([route, `${raw} (${code})`])
    }
  }
})

if (broken.length) {
  for (const [route, href] of broken) console.error(`${route}: ${href}`)
  console.error(
    `check-links: ${broken.length} broken link(s) in ${routes.length} pages`
  )
  process.exit(1)
}
console.log(
  `check-links: ${routes.length} pages rendered, all internal links resolve`
)
