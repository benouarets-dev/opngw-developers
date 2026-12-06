import type { MetadataRoute } from "next"

import { site } from "@/lib/site"

// Rendered on demand and cached by OpenNext, like every page.
export const dynamic = "force-static"

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${site.baseUrl}/sitemap.xml`,
  }
}
