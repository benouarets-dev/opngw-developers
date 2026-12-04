import type { MetadataRoute } from "next"

import { site } from "@/lib/site"

// Written to out/robots.txt by the static export.
export const dynamic = "force-static"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${site.baseUrl}/sitemap.xml`,
  }
}
