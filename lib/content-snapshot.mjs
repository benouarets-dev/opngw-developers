// A snapshot of the content repository: its Markdown and toc.yml files by path, its directories
// and the files below assets/ with the intrinsic size of each image. The site renders in workerd
// (OpenNext), which has no filesystem with the content, so a production build bundles the
// snapshot into the server code (lib/generated/content.json, written by
// scripts/bundle-content.mjs); `next dev` takes a fresh one from the directory on every request.
import fs from "node:fs"
import path from "node:path"

/** Intrinsic size of a PNG or WebP file (enough for width/height attributes). */
export function imageSize(bytes) {
  const b = Buffer.from(bytes)
  if (b.length >= 24 && b.subarray(1, 4).toString("ascii") === "PNG")
    return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) }
  if (
    b.length >= 30 &&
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

/** The snapshot of the content directory `root`. */
export function snapshot(root) {
  const files = {}
  const dirs = []
  const assets = {}
  const walk = (rel) => {
    const entries = fs
      .readdirSync(path.join(root, rel), { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))
    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue
      const key = rel ? `${rel}/${entry.name}` : entry.name
      const abs = path.join(root, key)
      if (entry.isDirectory()) {
        dirs.push(key)
        walk(key)
      } else if (!entry.isFile()) {
        continue
      } else if (key.startsWith("assets/")) {
        assets[key] = imageSize(fs.readFileSync(abs)) ?? {}
      } else if (entry.name.endsWith(".md") || entry.name === "toc.yml") {
        files[key] = fs.readFileSync(abs, "utf8")
      }
    }
  }
  walk("")
  return { files, dirs, assets }
}
