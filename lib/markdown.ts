// Markdown → hast on the server: GFM, callouts, code tabs, rewritten links, heading anchors and
// Shiki highlighting in both themes. The hast tree is turned into React in components/doc/markdown.
import path from "node:path"
import type { Element, ElementContent, Root as HastRoot } from "hast"
import { toString } from "hast-util-to-string"
import type {
  Blockquote,
  Code,
  Link,
  Paragraph,
  Root as MdastRoot,
  RootContent,
} from "mdast"
import rehypeAutolinkHeadings from "rehype-autolink-headings"
import rehypeSlug from "rehype-slug"
import remarkGfm from "remark-gfm"
import remarkParse from "remark-parse"
import remarkRehype from "remark-rehype"
import { createHighlighterCore, type HighlighterCore } from "shiki/core"
import { createJavaScriptRegexEngine } from "shiki/engine/javascript"
import { cache } from "react"
import { unified } from "unified"
import { SKIP, visit } from "unist-util-visit"

import { getContent, routeOf, type Page } from "./content"
import { sourceUrl } from "./site"
import { imageFigure } from "./images"
import { renderDiagram } from "./mermaid"
import { isLanguageGroup, languageLabel } from "./languages"
import { convertCommands, PACKAGE_MANAGERS } from "./package-managers"

export interface Heading {
  id: string
  title: string
  depth: 2 | 3
}

export interface RenderedPage {
  tree: HastRoot
  headings: Heading[]
}

const CALLOUT_TYPES = [
  "NOTE",
  "TIP",
  "IMPORTANT",
  "WARNING",
  "CAUTION",
] as const

/** Bare words of a code block's info string after the language (`sh npm` → `["npm"]`). */
export function metaFlags(meta: string | null | undefined): string[] {
  return (meta ?? "")
    .replace(/(\w+)=(?:"[^"]*"|'[^']*'|\S+)/g, "")
    .split(/\s+/)
    .filter(Boolean)
}

const SHELL_LANGS = new Set(["sh", "bash", "shell", "console", "zsh"])

/** `key="value"` pairs of a code block's info string after the language. */
export function parseMeta(
  meta: string | null | undefined
): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of (meta ?? "").matchAll(
    /(\w+)=(?:"([^"]*)"|'([^']*)'|(\S+))/g
  )) {
    out[m[1]] = m[2] ?? m[3] ?? m[4]
  }
  return out
}

// ---- remark plugins -----------------------------------------------------------------------------

/** `> [!NOTE]` blockquotes become `<callout type="note">`. */
function remarkCallouts() {
  return (tree: MdastRoot) => {
    visit(tree, "blockquote", (node: Blockquote) => {
      const first = node.children[0]
      if (first?.type !== "paragraph") return
      const text = first.children[0]
      if (text?.type !== "text") return
      const match = /^\[!(\w+)\][ \t]*(?:\r?\n)?/.exec(text.value)
      const type = match?.[1].toUpperCase()
      if (
        !match ||
        !CALLOUT_TYPES.includes(type as (typeof CALLOUT_TYPES)[number])
      )
        return
      text.value = text.value.slice(match[0].length)
      if (!text.value) first.children.shift()
      // A line break right after the marker (`[!NOTE]  ` + newline) is left as a leading break.
      if (first.children[0]?.type === "break") first.children.shift()
      if (first.children.length === 0) node.children.shift()
      node.data = {
        hName: "callout",
        hProperties: { type: type!.toLowerCase() },
      }
    })
  }
}

/**
 * Adjacent code blocks that each carry `tab="Label"` become one `<code-tabs>` group, adjacent
 * blocks flagged `example` become language tabs labelled by their language, and a
 * ```` ```sh npm ```` block becomes pnpm / npm / yarn / bun tabs with converted commands.
 */
function remarkCodeTabs() {
  return (tree: MdastRoot) => {
    visit(tree, (node) => {
      if ((node.data as { hName?: string } | undefined)?.hName === "code-tabs")
        return SKIP
      if (!("children" in node) || !Array.isArray(node.children)) return
      const children = node.children as RootContent[]
      const out: RootContent[] = []
      for (let i = 0; i < children.length; i++) {
        const child = children[i]
        if (
          child.type === "code" &&
          SHELL_LANGS.has(child.lang ?? "") &&
          metaFlags(child.meta).includes("npm")
        ) {
          const commands = convertCommands(child.value)
          out.push(
            tabsNode(
              PACKAGE_MANAGERS.map((pm) => ({
                type: "code",
                lang: "bash",
                meta: null,
                value: commands[pm],
              })),
              [...PACKAGE_MANAGERS],
              "package-manager"
            )
          )
        } else if (child.type === "code" && isExample(child)) {
          const group: Code[] = [child]
          while (
            children[i + 1]?.type === "code" &&
            isExample(children[i + 1] as Code)
          ) {
            group.push(children[++i] as Code)
          }
          out.push(
            tabsNode(
              group,
              group.map((c) => parseMeta(c.meta).tab ?? languageLabel(c.lang)),
              "language"
            )
          )
        } else if (child.type === "code" && parseMeta(child.meta).tab) {
          const group: Code[] = [child]
          while (
            children[i + 1]?.type === "code" &&
            parseMeta((children[i + 1] as Code).meta).tab
          ) {
            group.push(children[++i] as Code)
          }
          const labels = group.map((c) => parseMeta(c.meta).tab)
          out.push(
            tabsNode(
              group,
              labels,
              isLanguageGroup(labels) ? "language" : "code"
            )
          )
        } else {
          out.push(child)
        }
      }
      ;(node as { children: RootContent[] }).children = out
    })
  }
}

function isExample(code: Code): boolean {
  return metaFlags(code.meta).includes("example")
}

function tabsNode(
  group: Code[],
  labels: string[],
  variant: string
): RootContent {
  return {
    type: "paragraph",
    children: group as unknown as Paragraph["children"],
    data: {
      hName: "code-tabs",
      hProperties: { labels: labels.join("\u0000"), variant },
    },
  }
}

/**
 * Relative links to Markdown files become site routes (`../reference/cli.md#deploy` →
 * `/reference/cli#deploy`); links to other files of the repository go to GitHub.
 */
function remarkLinks(options: { file: string }) {
  return (tree: MdastRoot) => {
    visit(tree, "link", (node: Link) => {
      node.url = rewriteHref(node.url, options.file)
    })
  }
}

export function rewriteHref(url: string, file: string): string {
  if (!url || /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("//"))
    return url
  if (url.startsWith("#") || url.startsWith("/")) return url
  const [target, hash] = splitHash(url)
  const resolved = path.posix.normalize(
    path.posix.join(path.posix.dirname(file), target)
  )
  if (resolved.startsWith("..")) {
    // Above the content folder: another file of the same repository (Strata's docs/ folder).
    const source = sourceUrl(resolved)
    return source ? `${source}${hash ? `#${hash}` : ""}` : url
  }
  const anchor = hash ? `#${hash}` : ""
  if (resolved.endsWith(".md")) return `/${routeOf(resolved)}${anchor}`
  if (url.endsWith("/") || getContent().dirs.has(resolved)) {
    const route = resolved.replace(/\/$/, "").replace(/^\.$/, "")
    return `/${route}${anchor}`
  }
  return `${sourceUrl(resolved)}${anchor}`
}

function splitHash(url: string): [string, string | undefined] {
  const i = url.indexOf("#")
  return i < 0 ? [url, undefined] : [url.slice(0, i), url.slice(i + 1)]
}

// ---- rehype plugins -----------------------------------------------------------------------------

// Shiki with its JavaScript regex engine (workerd cannot compile WebAssembly at runtime) and a
// fixed set of grammars, imported statically so the server bundle holds these and no others.
// A language outside the set renders as plain text.
let highlighter: Promise<HighlighterCore> | undefined
const LANG_ALIASES: Record<string, string> = {
  sh: "bash",
  shell: "bash",
  console: "bash",
  zsh: "bash",
}

async function getHighlighter(): Promise<HighlighterCore> {
  highlighter ??= createHighlighterCore({
    themes: [
      import("shiki/themes/github-light.mjs"),
      import("shiki/themes/github-dark.mjs"),
    ],
    langs: [
      import("shiki/langs/bash.mjs"),
      import("shiki/langs/csharp.mjs"),
      import("shiki/langs/diff.mjs"),
      import("shiki/langs/docker.mjs"),
      import("shiki/langs/go.mjs"),
      import("shiki/langs/html.mjs"),
      import("shiki/langs/http.mjs"),
      import("shiki/langs/ini.mjs"),
      import("shiki/langs/java.mjs"),
      import("shiki/langs/javascript.mjs"),
      import("shiki/langs/json.mjs"),
      import("shiki/langs/jsonc.mjs"),
      import("shiki/langs/markdown.mjs"),
      import("shiki/langs/powershell.mjs"),
      import("shiki/langs/python.mjs"),
      import("shiki/langs/rust.mjs"),
      import("shiki/langs/sql.mjs"),
      import("shiki/langs/toml.mjs"),
      import("shiki/langs/tsx.mjs"),
      import("shiki/langs/typescript.mjs"),
      import("shiki/langs/xml.mjs"),
      import("shiki/langs/yaml.mjs"),
    ],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  })
  return highlighter
}

/**
 * A ```` ```mermaid title="…" alt="…" ```` block becomes a `<mermaid-diagram>` with the SVG
 * rendered on the server. A diagram that fails to render fails the page in production builds (the
 * gates render every page); in dev it shows the error in place.
 */
function mermaidFigure(
  source: string,
  meta: Record<string, string>,
  file: string
): Element {
  const title = meta.title ?? ""
  const description = meta.alt ?? ""
  try {
    if (!title || !description)
      throw new Error('needs title="…" and alt="…" in its info string')
    const { svg, width } = renderDiagram(source, title, description)
    return {
      type: "element",
      tagName: "mermaid-diagram",
      properties: { svg, width, title, description },
      children: [],
    }
  } catch (e) {
    const message = `${file}: mermaid diagram "${title}": ${(e as Error).message}`
    if (process.env.NODE_ENV === "production") throw new Error(message)
    return {
      type: "element",
      tagName: "callout",
      properties: { type: "caution" },
      children: [
        {
          type: "element",
          tagName: "p",
          properties: {},
          children: [{ type: "text", value: message }],
        },
      ],
    }
  }
}

/** `<pre><code class="language-x">` becomes a `<code-block>` with Shiki output inside. */
function rehypeCode(options: { file: string }) {
  const { file } = options
  return async (tree: HastRoot) => {
    const shiki = await getHighlighter()
    const jobs: { parent: Element | HastRoot; index: number; pre: Element }[] =
      []
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "pre" || index === undefined || !parent) return
      jobs.push({ parent: parent as Element, index, pre: node })
    })
    for (const { parent, index, pre } of jobs) {
      const code = pre.children.find(
        (c): c is Element => c.type === "element" && c.tagName === "code"
      )
      if (!code) continue
      const className =
        (code.properties.className as string[] | undefined) ?? []
      const raw =
        className.find((c) => c.startsWith("language-"))?.slice(9) ?? "text"
      const meta = parseMeta((code.data as { meta?: string } | undefined)?.meta)
      if (raw === "mermaid") {
        parent.children[index] = mermaidFigure(toString(code), meta, file)
        continue
      }
      let lang = LANG_ALIASES[raw] ?? raw
      if (!shiki.getLoadedLanguages().includes(lang)) lang = "text"
      const source = toString(code).replace(/\n$/, "")
      const highlighted = shiki.codeToHast(source, {
        lang,
        themes: { light: "github-light", dark: "github-dark" },
        defaultColor: false,
      })
      const block: Element = {
        type: "element",
        tagName: "code-block",
        properties: { title: meta.title, lang: raw },
        children: highlighted.children as ElementContent[],
      }
      parent.children[index] = block
    }
  }
}

/**
 * A paragraph that holds only an image of the content repository (`![Alt](../assets/x-light.webp
 * "Caption")`) becomes a `<doc-figure>`: served from `/assets/…`, with its `-dark` sibling for the
 * dark theme when there is one, and the title as caption.
 */
function rehypeImages(options: { file: string }) {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (index === undefined || !parent) return
      const inner = node.children.filter(
        (c) => !(c.type === "text" && !c.value.trim())
      )
      const img =
        node.tagName === "p" &&
        inner.length === 1 &&
        inner[0].type === "element" &&
        inner[0].tagName === "img"
          ? inner[0]
          : node.tagName === "img"
            ? node
            : undefined
      if (!img) return
      const figure = imageFigure(
        String(img.properties.src ?? ""),
        String(img.properties.alt ?? ""),
        img.properties.title ? String(img.properties.title) : undefined,
        options.file
      )
      if (!figure) return
      ;(parent as Element).children[index] = {
        type: "element",
        tagName: "doc-figure",
        properties: {
          light: figure.srcLight,
          dark: figure.srcDark,
          alt: figure.alt,
          caption: figure.caption,
          width: figure.width,
          height: figure.height,
        },
        children: [],
      }
      return SKIP
    })
  }
}

/**
 * An explicit anchor on a line of its own (`<a id="code"></a>`, e.g. one per diagnostic code in
 * reference/wrangler.md) becomes an empty span with that id; other raw HTML stays dropped.
 */
function remarkAnchors() {
  return (tree: MdastRoot) => {
    // remark parses the line as a paragraph of two inline html nodes: `<a id="…">` and `</a>`.
    visit(tree, "paragraph", (node, index, parent) => {
      const html = node.children
        .map((c) => (c.type === "html" ? c.value : "\0"))
        .join("")
      const m = /^<a\s+id="([\w-]+)"\s*>\s*<\/a>$/.exec(html.trim())
      if (!m || !parent || index === undefined) return
      parent.children.splice(index, 1, {
        type: "paragraph",
        children: [],
        data: { hName: "span", hProperties: { id: m[1] } },
      } as Paragraph)
      return [SKIP, index + 1]
    })
  }
}

// ---- pipeline -----------------------------------------------------------------------------------

function processor(page: Page, options: { full: boolean }) {
  const base = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkCallouts)
    .use(remarkCodeTabs)
    .use(remarkAnchors)
    .use(remarkLinks, { file: page.file })
    .use(remarkRehype)
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, {
      behavior: "wrap",
      test: ["h2", "h3", "h4"],
      properties: { className: ["heading-anchor"] },
    })
  // Code and images come after the heading ids, so the headings are the same without them.
  return options.full
    ? base
        .use(rehypeCode, { file: page.file })
        .use(rehypeImages, { file: page.file })
    : base
}

async function render(
  page: Page,
  options: { full: boolean }
): Promise<RenderedPage> {
  const pipeline = processor(page, options)
  const tree = (await pipeline.run(pipeline.parse(page.body))) as HastRoot
  const headings: Heading[] = []
  visit(tree, "element", (node: Element) => {
    if (
      (node.tagName === "h2" || node.tagName === "h3") &&
      node.properties.id
    ) {
      headings.push({
        id: String(node.properties.id),
        title: toString(node),
        depth: node.tagName === "h2" ? 2 : 3,
      })
    }
  })
  return { tree, headings }
}

/** The rendered page, once per request: pages are rendered on demand and cached by OpenNext. */
export const getRenderedPage = cache((page: Page): Promise<RenderedPage> =>
  render(page, { full: true })
)

/** The h2 and h3 headings of a page, without highlighting code (for the search index). */
export async function getHeadings(page: Page): Promise<Heading[]> {
  return (await render(page, { full: false })).headings
}
