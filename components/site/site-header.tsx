import { ArrowUpRightIcon } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { getContent, sectionsOf } from "@/lib/content"
import { site } from "@/lib/site"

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
        <MobileNav
          areas={areas}
          wordmark={site.wordmark}
          links={site.headerLinks}
        />
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Mark />
          <span className="font-semibold tracking-tight">
            {site.wordmark.strong}{" "}
            <span className="font-normal text-muted-foreground">
              {site.wordmark.muted}
            </span>
          </span>
        </Link>
        <AreaNav
          areas={areas.map(({ name, slug, href }) => ({ name, slug, href }))}
        />
        {site.headerLinks.length > 0 && (
          <nav
            aria-label="Related sites"
            className="hidden shrink-0 items-center gap-1 border-l pl-2 md:flex md:pl-4"
          >
            {site.headerLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                title={link.description}
                className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {link.label}
                <ArrowUpRightIcon
                  aria-hidden
                  className="size-3.5 text-muted-foreground"
                />
              </a>
            ))}
          </nav>
        )}
        <div className="ml-auto flex items-center gap-1">
          <Search />
          <Button
            variant="ghost"
            size="icon"
            nativeButton={false}
            render={
              <a href={site.contentRepo} target="_blank" rel="noreferrer" />
            }
            aria-label={site.repoLabel}
          >
            <GitHubIcon />
          </Button>
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
