// The search index: one document per page and one per h2/h3 heading, serialized by MiniSearch
// (app/search.json, rendered on demand and cached like the pages) and loaded by the search dialog on first open.
import MiniSearch from "minisearch"

import { getContent } from "./content"
import { getHeadings } from "./markdown"
import { SEARCH_OPTIONS } from "./search-options"

export interface SearchDoc {
  id: string
  /** Page title. */
  title: string
  /** Heading text for heading documents, empty for the page itself. */
  heading: string
  description: string
  area: string
  url: string
}

export async function buildSearchIndex() {
  const { areas, pages } = getContent()
  const areaName = new Map(areas.map((a) => [a.slug, a.name]))
  const docs: SearchDoc[] = []
  for (const page of pages.values()) {
    const url = `/${page.route}`
    const area = areaName.get(page.area) ?? page.area
    docs.push({
      id: url,
      title: page.meta.title,
      heading: "",
      description: page.meta.description ?? "",
      area,
      url,
    })
    const headings = await getHeadings(page)
    for (const h of headings) {
      docs.push({
        id: `${url}#${h.id}`,
        title: page.meta.title,
        heading: h.title,
        description: "",
        area,
        url: `${url}#${h.id}`,
      })
    }
  }
  const index = new MiniSearch<SearchDoc>(SEARCH_OPTIONS)
  index.addAll(docs)
  return index.toJSON()
}
