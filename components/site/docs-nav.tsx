"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

import type { NavSection } from "@/lib/content"
import { cn } from "@/lib/utils"

/** The docs navigation as plain lists, for the mobile sheet (same look as the sidebar). */
export function DocsNav({
  sections,
  onNavigate,
  className,
}: {
  sections: NavSection[]
  onNavigate?: () => void
  className?: string
}) {
  const pathname = usePathname()
  return (
    <div className={cn("flex flex-col gap-6", className)}>
      {sections.map((section, i) => (
        <div key={`${section.title}-${i}`} className="flex flex-col gap-1">
          <h2 className="px-2 pb-1 text-xs font-medium text-muted-foreground">
            {section.title}
          </h2>
          <ul className="flex flex-col gap-0.5">
            {section.links.map((link) => {
              const active = pathname === link.route
              return (
                <li key={link.route}>
                  <Link
                    href={link.route}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-8 items-center rounded-md px-2 text-sm text-foreground/80 outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                      active && "bg-accent font-medium text-accent-foreground"
                    )}
                  >
                    {link.name}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
