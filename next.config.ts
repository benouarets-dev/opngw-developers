import type { NextConfig } from "next"

// developers.opngw.com and strata.opngw.com run as an opngw isolate through OpenNext for
// Cloudflare (open-next.config.ts, wrangler.jsonc): pages render on demand in workerd and are
// cached per build in a KV namespace. NEXT_DIST_DIR builds into another directory (only for
// `next dev`, see scripts/dev-strata.sh); OpenNext reads the build from .next.
const nextConfig: NextConfig = {
  // Hosts that may load dev resources (hot reload, chunks) when the dev server runs behind a
  // proxy or on another host, e.g. DEV_ORIGINS=app.dev.opngw.lab,*.dev.opngw.lab
  allowedDevOrigins: (process.env.DEV_ORIGINS ?? "")
    .split(",")
    .map((host) => host.trim())
    .filter(Boolean),
  // The site of the build (lib/site.ts), inlined: the worker has no build environment.
  env: { OPNGW_SITE: process.env.OPNGW_SITE || "developers" },
  ...(process.env.NEXT_DIST_DIR ? { distDir: process.env.NEXT_DIST_DIR } : {}),
  poweredByHeader: false,
  trailingSlash: false,
  // The site uses plain <img> (components/doc/figure.tsx), never next/image: images are static
  // assets as they are. The IMAGES binding (wrangler.jsonc, opngw.yaml) backs /_next/image anyway.
  images: { unoptimized: true },
  // public/_headers sets these on static assets only (as on Cloudflare); rendered responses get
  // them here.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ]
  },
}

export default nextConfig
