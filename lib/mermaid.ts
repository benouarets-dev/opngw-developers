// ```mermaid blocks → inline SVG at build time, with beautiful-mermaid: pure TypeScript, no browser
// and no client JavaScript. The SVG takes every color from the site tokens through CSS variables,
// so one render serves the light and the dark theme and follows the theme toggle without a reload.
import { createHash } from "node:crypto"

import { renderMermaidSVG, type RenderOptions } from "beautiful-mermaid"

/**
 * Colors of the diagram. beautiful-mermaid reads `--bg`, `--fg`, `--line`, `--accent`, `--muted`,
 * `--surface` and `--border` on the `<svg>`; the site defines `--muted`, `--accent` and `--border`
 * itself (as surface colors), so every one of them is set explicitly here and none is inherited.
 */
const COLORS: RenderOptions = {
  bg: "var(--background)",
  fg: "var(--foreground)",
  line: "color-mix(in srgb, var(--foreground) 45%, var(--background))",
  accent: "color-mix(in srgb, var(--foreground) 80%, var(--background))",
  muted: "var(--muted-foreground)",
  surface: "color-mix(in srgb, var(--foreground) 4%, var(--background))",
  border: "color-mix(in srgb, var(--foreground) 24%, var(--background))",
  transparent: true,
  padding: 24,
}

export interface Diagram {
  /** The `<svg>` markup, scoped to `id`. */
  svg: string
  /** Natural width in CSS pixels (the viewBox width). */
  width: number
  id: string
}

const cache = new Map<string, Diagram>()

/**
 * Renders a Mermaid diagram to an accessible, self-contained SVG. `title` becomes the SVG's
 * accessible name, `description` its accessible description. Throws on syntax errors.
 */
export function renderDiagram(
  source: string,
  title: string,
  description: string
): Diagram {
  const key = createHash("sha1")
    .update(`${source}\u0000${title}\u0000${description}`)
    .digest("hex")
  const hit = cache.get(key)
  if (hit) return hit
  const id = `mermaid-${key.slice(0, 10)}`
  const raw = renderMermaidSVG(source, COLORS)
  const diagram = { ...scope(raw, id, title, description), id }
  cache.set(key, diagram)
  return diagram
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

/**
 * Makes the SVG safe to inline next to others: no web font import, styles scoped to the SVG's id
 * instead of every `svg` and `text` of the page, unique ids for markers, no fixed size, and the
 * accessible name and description.
 */
function scope(
  svg: string,
  id: string,
  title: string,
  description: string
): { svg: string; width: number } {
  let out = svg
    .replace(/^\s*@import[^\n]*\n/m, "")
    .replace(/^\s*text\s*\{[^}]*\}\s*\n/m, "")
    .replace(/(<style>[\s\S]*?)(^|\n)(\s*)svg\s*\{/m, `$1$2$3#${id} {`)

  const ids = [...out.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
  for (const old of new Set(ids)) {
    const esc = old.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    out = out
      .replace(new RegExp(`\\sid="${esc}"`, "g"), ` id="${id}-${old}"`)
      .replace(new RegExp(`url\\(#${esc}\\)`, "g"), `url(#${id}-${old})`)
      .replace(new RegExp(`href="#${esc}"`, "g"), `href="#${id}-${old}"`)
  }

  const open = /<svg\b[^>]*>/.exec(out)
  if (!open) throw new Error("mermaid: renderer returned no <svg>")
  const viewBox = /viewBox="([^"]+)"/.exec(open[0])?.[1].split(/\s+/)
  const width = viewBox ? Math.ceil(Number(viewBox[2])) : 600
  const style = /style="([^"]*)"/.exec(open[0])?.[1] ?? ""
  const tag =
    `<svg xmlns="http://www.w3.org/2000/svg" id="${id}" viewBox="${viewBox?.join(" ") ?? ""}" ` +
    `role="img" aria-labelledby="${id}-title" aria-describedby="${id}-desc" style="${style}">` +
    `<title id="${id}-title">${escapeXml(title)}</title>` +
    `<desc id="${id}-desc">${escapeXml(description)}</desc>`
  out = out.replace(open[0], tag)
  return { svg: out, width }
}
