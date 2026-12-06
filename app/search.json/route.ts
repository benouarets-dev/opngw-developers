import { buildSearchIndex } from "@/lib/search"

// Rendered on demand on the first request of a build and cached by OpenNext like the pages.
export const dynamic = "force-static"

export async function GET() {
  return Response.json(await buildSearchIndex())
}
