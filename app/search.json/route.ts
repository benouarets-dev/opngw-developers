import { buildSearchIndex } from "@/lib/search"

// Written to out/search.json by the static export.
export const dynamic = "force-static"

export async function GET() {
  return Response.json(await buildSearchIndex())
}
