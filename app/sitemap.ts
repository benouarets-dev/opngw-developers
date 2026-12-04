import type { MetadataRoute } from "next"

import { getContent } from "@/lib/content"
import { site } from "@/lib/site"

// Written to out/sitemap.xml by the static export: the home page and every content page.
export const dynamic = "force-static"

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [...getContent().pages.values()]
    .filter((page) => page.route !== "")
    .sort((a, b) => a.route.localeCompare(b.route))
  return [
    { url: `${site.baseUrl}/` },
    ...pages.map((page) => ({
      url: `${site.baseUrl}/${page.route}`,
      ...(page.meta.updated ? { lastModified: page.meta.updated } : {}),
    })),
  ]
}
