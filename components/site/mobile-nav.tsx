"use client"

import { ArrowUpRightIcon, MenuIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import type { HeaderLink, Site } from "@/lib/site"
import { cn } from "@/lib/utils"

import { Mark } from "./mark"
import { DocsNav } from "./docs-nav"
import type { NavArea } from "./nav-types"

/**
 * Navigation on small screens: the areas, the links to related sites and the sidebar of the
 * current area, in a sheet.
 */
export function MobileNav({
  areas,
  wordmark,
  links,
}: {
  areas: NavArea[]
  wordmark: Site["wordmark"]
  links: HeaderLink[]
}) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  const current = areas.find(
    (a) => pathname === a.href || pathname.startsWith(`${a.href}/`)
  )
  const close = () => setOpen(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open navigation"
          />
        }
      >
        <MenuIcon />
      </SheetTrigger>
      <SheetContent side="left" className="w-80 gap-0 p-0">
        <SheetHeader className="border-b px-4 py-3">
          <SheetTitle>
            <Link href="/" onClick={close} className="flex items-center gap-2">
              <Mark />
              <span className="font-semibold">
                {wordmark.strong} {wordmark.muted}
              </span>
            </Link>
          </SheetTitle>
        </SheetHeader>
        <nav
          aria-label="Documentation"
          className="flex flex-col gap-6 overflow-y-auto px-2 py-4"
        >
          <ul className="flex flex-col gap-0.5">
            {areas.map((area) => (
              <li key={area.slug}>
                <Link
                  href={area.href}
                  onClick={close}
                  className={cn(
                    "flex h-8 items-center rounded-md px-2 text-sm hover:bg-accent",
                    current?.slug === area.slug && "font-medium"
                  )}
                >
                  {area.name}
                </Link>
              </li>
            ))}
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={close}
                  className="flex h-8 items-center gap-1 rounded-md px-2 text-sm font-medium hover:bg-accent"
                >
                  {link.label}
                  <ArrowUpRightIcon
                    aria-hidden
                    className="size-3.5 text-muted-foreground"
                  />
                </a>
              </li>
            ))}
          </ul>
          {current && (
            <DocsNav
              sections={current.sections}
              onNavigate={close}
              className="border-t pt-4"
            />
          )}
        </nav>
      </SheetContent>
    </Sheet>
  )
}
