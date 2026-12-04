import fs from "node:fs"
import path from "node:path"

import { docsDir } from "@/lib/content"
import { listAssets } from "@/lib/images"

// Files of the content repository's assets/ folder (screenshots, images), served at /assets/….
// The static export writes each of them to out/assets/.
export const dynamic = "force-static"
export const dynamicParams = false

const TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".gif": "image/gif",
}

// A static export needs at least one generated path; without assets this placeholder is it.
const PLACEHOLDER = "none.txt"

export function generateStaticParams() {
  const files = listAssets()
    .filter((f) => path.extname(f).toLowerCase() in TYPES)
    .map((f) => ({ path: f.split(path.sep) }))
  return files.length ? files : [{ path: [PLACEHOLDER] }]
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const rel = (await params).path.map(decodeURIComponent).join("/")
  if (rel === PLACEHOLDER)
    return new Response("no assets\n", {
      headers: { "Content-Type": "text/plain" },
    })
  const root = path.join(docsDir(), "assets")
  const file = path.resolve(root, rel)
  const type = TYPES[path.extname(file).toLowerCase()]
  if (!file.startsWith(root + path.sep) || !type || !fs.existsSync(file))
    return new Response("Not found", { status: 404 })
  return new Response(fs.readFileSync(file), {
    headers: { "Content-Type": type },
  })
}
