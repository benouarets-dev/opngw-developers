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
    description: area.description,
    sections: sectionsOf(area),
  }))
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 site-gutter backdrop-blur-md supports-backdrop-filter:bg-background/80">
      <div className="rail-frame flex h-14 items-center gap-2 px-3 sm:px-6 md:gap-4 lg:px-8">
        <MobileNav
          areas={areas}
          wordmark={site.wordmark}
          links={site.headerLinks}
        />
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 font-display text-[1.0625rem] font-semibold tracking-[-0.02em]"
        >
          <Mark className="h-[19px]" />
          <span>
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
            className="hidden shrink-0 items-center gap-1 border-l pl-2 lg:flex"
          >
            {site.headerLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                title={link.description}
                className="inline-flex h-8 items-center gap-1 px-2.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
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
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Search
            areas={areas.map(({ name, href, description }) => ({
              name,
              href,
              description,
            }))}
          />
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
