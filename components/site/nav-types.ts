import type { NavSection } from "@/lib/content"

/** What client navigation needs from the content: areas with their sidebar sections. */
export interface NavArea {
  name: string
  slug: string
  href: string
  sections: NavSection[]
}
