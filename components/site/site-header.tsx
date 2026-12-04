import Link from "next/link"

import { Button } from "@/components/ui/button"
import { DOCS_REPO, getContent, sectionsOf } from "@/lib/content"

import { AreaNav } from "./area-nav"
import { GitHubIcon } from "./icons"
import { Mark } from "./mark"
import { MobileNav } from "./mobile-nav"
import { Search } from "./search"
import { ThemeToggle } from "./theme-toggle"

export function SiteHeader() {
  const areas = getContent().areas.map((area) => ({
    name: area.name,
    slug: area.slug,
    href: area.href,
    sections: sectionsOf(area),
  }))
  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/80 backdrop-blur supports-backdrop-filter:bg-background/60">
      <div className="mx-auto flex h-14 max-w-screen-2xl items-center gap-2 px-4 md:gap-4 md:px-6">
        <MobileNav areas={areas} />
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Mark />
          <span className="font-semibold tracking-tight">
            opngw{" "}
            <span className="font-normal text-muted-foreground">docs</span>
          </span>
        </Link>
        <AreaNav
          areas={areas.map(({ name, slug, href }) => ({ name, slug, href }))}
        />
        <div className="ml-auto flex items-center gap-1">
          <Search />
          <Button
            variant="ghost"
            size="icon"
            nativeButton={false}
            render={<a href={DOCS_REPO} target="_blank" rel="noreferrer" />}
            aria-label="Documentation on GitHub"
          >
            <GitHubIcon />
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
