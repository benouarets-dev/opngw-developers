import type { NextConfig } from "next"

// developers.opngw.com is a static site: `next build` exports it to out/.
// NEXT_DIST_DIR (used by scripts/check.sh) builds into another directory so a running `next dev`
// keeps its .next; with `output: "export"` that directory then holds the exported site.
const nextConfig: NextConfig = {
  output: "export",
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  poweredByHeader: false,
  trailingSlash: false,
  images: { unoptimized: true },
}

export default nextConfig
