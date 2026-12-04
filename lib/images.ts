// Images of the content repository: `assets/**` of opngw-docs, served by app/assets at `/assets/…`.
import fs from "node:fs"
import path from "node:path"

import { docsDir } from "./content"

export interface ImageFigure {
  srcLight: string
  /** The `-dark` sibling of a `-light` image, when it exists. */
  srcDark?: string
  alt: string
  caption?: string
  width?: number
  height?: number
}

/** Intrinsic size of a PNG or WebP file (enough for width/height attributes). */
export function imageSize(
  file: string
): { width: number; height: number } | undefined {
  const b = fs.readFileSync(file)
  if (b.subarray(1, 4).toString("ascii") === "PNG")
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
  if (
    b.subarray(0, 4).toString("ascii") === "RIFF" &&
    b.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    const chunk = b.subarray(12, 16).toString("ascii")
    if (chunk === "VP8X")
      return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) }
    if (chunk === "VP8 ")
      return {
        width: b.readUInt16LE(26) & 0x3fff,
        height: b.readUInt16LE(28) & 0x3fff,
      }
    if (chunk === "VP8L") {
      const bits = b.readUInt32LE(21)
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
    }
  }
  return undefined
}

/**
 * The figure for an image reference of a page, or undefined when `src` is not a file of the
 * content repository's `assets/` folder (absolute URLs stay plain images).
 */
export function imageFigure(
  src: string,
  alt: string,
  caption: string | undefined,
  pageFile: string
): ImageFigure | undefined {
  if (!src || /^[a-z][a-z0-9+.-]*:/i.test(src) || src.startsWith("/"))
    return undefined
  const resolved = path.posix.normalize(
    path.posix.join(path.posix.dirname(pageFile), src)
  )
  if (!resolved.startsWith("assets/")) return undefined
  const abs = path.join(docsDir(), resolved)
  if (!fs.existsSync(abs)) {
    if (process.env.NODE_ENV === "production")
      throw new Error(`${pageFile}: image ${src} does not exist`)
    return { srcLight: `/${resolved}`, alt, caption }
  }
  const dark = resolved.replace(/-light(\.\w+)$/, "-dark$1")
  const hasDark = dark !== resolved && fs.existsSync(path.join(docsDir(), dark))
  return {
    srcLight: `/${resolved}`,
    srcDark: hasDark ? `/${dark}` : undefined,
    alt,
    caption,
    ...imageSize(abs),
  }
}

/** Every file below `assets/` of the content repository, relative to it. */
export function listAssets(): string[] {
  const root = path.join(docsDir(), "assets")
  if (!fs.existsSync(root)) return []
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      if (e.name.startsWith(".")) return []
      const p = path.join(dir, e.name)
      return e.isDirectory() ? walk(p) : [path.relative(root, p)]
    })
  return walk(root)
}
