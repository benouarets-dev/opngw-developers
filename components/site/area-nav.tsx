"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"

import type { NavArea } from "./nav-types"

/** The areas as tabs in the header; the one of the current page is marked. */
export function AreaNav({
  areas,
}: {
  areas: Pick<NavArea, "name" | "slug" | "href">[]
}) {
  const pathname = usePathname()
  return (
    <nav
      aria-label="Areas"
      className="no-scrollbar hidden items-center gap-1 overflow-x-auto lg:flex"
    >
      {areas.map((area) => {
        const active =
          pathname === area.href || pathname.startsWith(`${area.href}/`)
        return (
          <Link
            key={area.slug}
            href={area.href}
            aria-current={active ? "true" : undefined}
            className={cn(
              "inline-flex h-8 items-center px-2.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-offset-[-2px]",
              active && "bg-accent font-medium text-foreground"
            )}
          >
            {area.name}
          </Link>
        )
      })}
    </nav>
  )
}
