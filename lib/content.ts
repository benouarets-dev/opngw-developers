// The content model: areas, sidebars and pages read from the Markdown content repository
// (opngw-docs, or the docs/ folder of Strata; see lib/site.ts). Its contract is the README of
// opngw-docs.
//
// Production builds read the snapshot bundled at build time (lib/generated/content.json, written
// by scripts/bundle-content.mjs), once per isolate: the site renders in workerd, without the
// content directory. `next dev` reads the directory on every request, so edits in ../opngw-docs
// show on reload.
import path from "node:path"
import { cache } from "react"
import { parse as parseYaml } from "yaml"

import { snapshot, type Snapshot } from "./content-snapshot.mjs"
import bundled from "./generated/content.json"
import { defaultDocsDir, site } from "./site"

export const AUDIENCES = ["developers", "administrators", "operators"] as const
export type Audience = (typeof AUDIENCES)[number]

/** An area of the root toc.yml, e.g. Developers. */
export interface Area {
  name: string
  /** Folder name and first URL segment, e.g. `developers`. */
  slug: string
  description: string
  /** Route of the area's landing page. */
  href: string
  toc: TocNode[]
}

export type TocNode =
  | { kind: "page"; name: string; route: string }
  | { kind: "group"; name: string; items: TocNode[] }

export interface FrontMatter {
  title: string
  description?: string
  updated?: string
  audience: Audience[]
  tags: string[]
}

export interface Page {
  /** Site route without a leading slash, e.g. `developers/databases`. */
  route: string
  /** Path of the Markdown file relative to the content root. */
  file: string
  area: string
  meta: FrontMatter
  body: string
}

export interface Content {
  areas: Area[]
  pages: Map<string, Page>
  /** Directories relative to the content root. */
  dirs: Set<string>
  /** Files below `assets/` relative to the content root, images with their size. */
  assets: Snapshot["assets"]
}

/** Absolute path of the content in dev (`OPNGW_DOCS_DIR`, default per site, e.g. `../opngw-docs`). */
export function docsDir(): string {
  const cwd = /* turbopackIgnore: true */ process.cwd()
  return path.resolve(cwd, process.env.OPNGW_DOCS_DIR || defaultDocsDir(cwd))
}

const isProduction = process.env.NODE_ENV === "production"

function once<T>(fn: () => T): () => T {
  let value: { v: T } | undefined
  return () => (value ??= { v: fn() }).v
}

/** Content of the repository; memoized for the process in builds, per request in dev. */
export const getContent: () => Content = isProduction
  ? once(loadContent)
  : cache(loadContent)

/** Route (without slash) of a Markdown file relative to the content root. */
export function routeOf(file: string): string {
  const withoutExt = file.replace(/\.md$/, "")
  if (withoutExt === "index") return ""
  return withoutExt.replace(/\/index$/, "")
}

/** The content's files: the bundled snapshot in production builds, the directory in dev. */
function source(): Snapshot {
  if (!isProduction) return snapshot(docsDir())
  if (bundled.site !== site.id) {
    throw new Error(
      `lib/generated/content.json holds ${bundled.site}, this build is ${site.id}; run scripts/bundle-content.mjs`
    )
  }
  return bundled
}

function loadContent(): Content {
  const src = source()
  const dirs = new Set(src.dirs)
  const rootToc = readYaml(src, "toc.yml") as {
    items?: RawAreaItem[]
  }
  const pages = new Map<string, Page>()
  const areas: Area[] = []

  for (const item of rootToc?.items ?? []) {
    const slug = String(item.href ?? "").replace(/\/+$/, "")
    if (!slug || !dirs.has(slug)) {
      problem(
        `toc.yml: area "${item.name}" points to missing folder "${item.href}"`
      )
      continue
    }
    for (const file of markdownOf(src, slug)) {
      const page = readPage(src, file, slug)
      if (page) pages.set(page.route, page)
    }
    const areaToc = readYaml(src, `${slug}/toc.yml`) as {
      items?: RawTocItem[]
    }
    const toc = (areaToc?.items ?? []).flatMap((node) =>
      toTocNode(node, slug, `${slug}/toc.yml`, pages)
    )
    areas.push({
      name: String(item.name ?? slug),
      slug,
      description: String(item.description ?? ""),
      href: `/${slug}`,
      toc,
    })
  }
  return { areas, pages, dirs, assets: src.assets }
}

interface RawAreaItem {
  name?: string
  href?: string
  description?: string
}
interface RawTocItem {
  name?: string
  href?: string
  items?: RawTocItem[]
}

function toTocNode(
  node: RawTocItem,
  dir: string,
  tocFile: string,
  pages: Map<string, Page>
): TocNode[] {
  const name = String(node.name ?? "")
  if (Array.isArray(node.items)) {
    return [
      {
        kind: "group",
        name,
        items: node.items.flatMap((child) =>
          toTocNode(child, dir, tocFile, pages)
        ),
      },
    ]
  }
  if (!node.href) {
    problem(`${tocFile}: "${name}" has neither href nor items`)
    return []
  }
  const file = path.posix.normalize(path.posix.join(dir, node.href))
  const route = routeOf(file)
  if (!pages.has(route)) {
    problem(`${tocFile}: "${name}" points to missing page ${node.href}`)
    return []
  }
  return [{ kind: "page", name, route: `/${route}` }]
}

/** Markdown files below `dir`, in path order (hidden files are not in the snapshot). */
function markdownOf(src: Snapshot, dir: string): string[] {
  return Object.keys(src.files)
    .filter((file) => file.startsWith(`${dir}/`) && file.endsWith(".md"))
    .sort()
}

function readPage(src: Snapshot, file: string, area: string): Page | undefined {
  const source = src.files[file]
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(source)
  let data: Record<string, unknown> = {}
  if (match) {
    try {
      data = (parseYaml(match[1]) as Record<string, unknown>) ?? {}
    } catch (error) {
      problem(`${file}: invalid front matter (${(error as Error).message})`)
    }
  } else {
    problem(`${file}: no front matter`)
  }
  const body = match ? source.slice(match[0].length) : source
  const route = routeOf(file)
  return {
    route,
    file,
    area,
    body,
    meta: {
      title: data.title ? String(data.title) : titleFromRoute(route),
      description: data.description ? String(data.description) : undefined,
      updated: dateOf(data.updated),
      audience: listOf(data.audience).filter((a): a is Audience =>
        (AUDIENCES as readonly string[]).includes(a)
      ),
      tags: listOf(data.tags),
    },
  }
}

function listOf(value: unknown): string[] {
  if (value == null) return []
  return (Array.isArray(value) ? value : [value])
    .map((v) => String(v).trim())
    .filter(Boolean)
}

function dateOf(value: unknown): string | undefined {
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))
    return value
  return undefined
}

function titleFromRoute(route: string): string {
  const last = route.split("/").pop() || "Home"
  return last.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase())
}

function readYaml(src: Snapshot, file: string): unknown {
  if (!(file in src.files)) {
    problem(`missing ${file}`)
    return undefined
  }
  return parseYaml(src.files[file])
}

/** Content errors break production builds and only warn in dev, where content is in flux. */
function problem(message: string): void {
  if (isProduction && process.env.OPNGW_DOCS_LENIENT !== "1") {
    throw new Error(`opngw-docs: ${message}`)
  }
  console.warn(`opngw-docs: ${message}`)
}

// ---- Navigation helpers ------------------------------------------------------------------------

export function getArea(slug: string): Area | undefined {
  return getContent().areas.find((a) => a.slug === slug)
}

export function getPage(route: string): Page | undefined {
  return getContent().pages.get(route)
}

/** Pages of an area in sidebar order. */
export function flattenToc(
  nodes: TocNode[]
): { name: string; route: string }[] {
  return nodes.flatMap((n) => (n.kind === "page" ? [n] : flattenToc(n.items)))
}

/** Names of the groups that lead to `route` in the sidebar, outermost first. */
export function groupsOf(
  nodes: TocNode[],
  route: string
): string[] | undefined {
  for (const node of nodes) {
    if (node.kind === "page" && node.route === route) return []
    if (node.kind === "group") {
      const inner = groupsOf(node.items, route)
      if (inner) return [node.name, ...inner]
    }
  }
  return undefined
}

/** A labelled block of the sidebar. */
export interface NavSection {
  title: string
  links: { name: string; route: string }[]
}

/**
 * The sidebar of an area as flat labelled sections, like ui.opngw.com: top-level pages under the
 * area's name, every group as its own section, nested groups as further sections (no indentation).
 */
export function sectionsOf(area: Pick<Area, "name" | "toc">): NavSection[] {
  const sections: NavSection[] = []
  const walk = (title: string, nodes: TocNode[]) => {
    const section: NavSection = { title, links: [] }
    sections.push(section)
    for (const node of nodes) {
      if (node.kind === "page")
        section.links.push({ name: node.name, route: node.route })
      else walk(node.name, node.items)
    }
  }
  walk(area.name, area.toc)
  return sections.filter((s) => s.links.length > 0)
}
