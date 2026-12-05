import type { NextConfig } from "next"

// developers.opngw.com is a static site: `next build` exports it to out/.
// NEXT_DIST_DIR (used by scripts/check.sh) builds into another directory so a running `next dev`
// keeps its .next; with `output: "export"` that directory then holds the exported site.
const nextConfig: NextConfig = {
  // Hosts that may load dev resources (hot reload, chunks) when the dev server runs behind a
  // proxy or on another host, e.g. DEV_ORIGINS=app.dev.opngw.lab,*.dev.opngw.lab
  allowedDevOrigins: (process.env.DEV_ORIGINS ?? "")
    .split(",")
    .map((host) => host.trim())
    .filter(Boolean),
  output: "export",
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  poweredByHeader: false,
  trailingSlash: false,
  images: { unoptimized: true },
}

export default nextConfig
