// Images of the content repository: `assets/**` of opngw-docs, copied to public/assets by
// scripts/bundle-content.mjs and served as static assets at `/assets/…`.
import path from "node:path"

import { getContent } from "./content"

export interface ImageFigure {
  srcLight: string
  /** The `-dark` sibling of a `-light` image, when it exists. */
  srcDark?: string
  alt: string
  caption?: string
  width?: number
  height?: number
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
  const { assets } = getContent()
  const size = assets[resolved]
  if (!size) {
    if (process.env.NODE_ENV === "production")
      throw new Error(`${pageFile}: image ${src} does not exist`)
    return { srcLight: `/${resolved}`, alt, caption }
  }
  const dark = resolved.replace(/-light(\.\w+)$/, "-dark$1")
  const hasDark = dark !== resolved && dark in assets
  return {
    srcLight: `/${resolved}`,
    srcDark: hasDark ? `/${dark}` : undefined,
    alt,
    caption,
    ...(size.width && size.height
      ? { width: size.width, height: size.height }
      : {}),
  }
}
