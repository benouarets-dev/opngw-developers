/** MiniSearch options shared by the index build and the search dialog (must match). */
export const SEARCH_OPTIONS = {
  fields: ["title", "heading", "description"],
  storeFields: ["title", "heading", "description", "area", "url"],
  searchOptions: { boost: { title: 3, heading: 2 }, prefix: true, fuzzy: 0.2 },
}
