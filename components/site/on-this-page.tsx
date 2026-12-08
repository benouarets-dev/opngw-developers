"use client"

import { useCallback, useState } from "react"

import type { Heading } from "@/lib/markdown"
import { cn } from "@/lib/utils"

/** "On this page": h2/h3 links, the one in view highlighted (observer bound by a ref callback). */
export function OnThisPage({ headings }: { headings: Heading[] }) {
  const [active, setActive] = useState<string | undefined>(undefined)
  const observe = useCallback(
    (node: HTMLElement | null) => {
      if (!node) return
      const observer = new IntersectionObserver(
        (records) => {
          const visible = records.find((r) => r.isIntersecting)
          if (visible) setActive(visible.target.id)
        },
        { rootMargin: "0% 0% -75% 0%" }
      )
      for (const heading of headings) {
        const el = document.getElementById(heading.id)
        if (el) observer.observe(el)
      }
      return () => observer.disconnect()
    },
    [headings]
  )
  if (headings.length === 0) return null
  return (
    <nav
      ref={observe}
      aria-labelledby="on-this-page"
      className="flex flex-col gap-2 text-sm"
    >
      <h2
        id="on-this-page"
        className="font-mono text-xs font-medium tracking-wider uppercase"
      >
        On this page
      </h2>
      <ul className="flex flex-col gap-1.5">
        {headings.map((h) => (
          <li key={h.id} className={cn(h.depth === 3 && "pl-3")}>
            <a
              href={`#${h.id}`}
              aria-current={active === h.id ? "location" : undefined}
              className={cn(
                "block text-muted-foreground transition-colors hover:text-foreground",
                active === h.id && "text-foreground"
              )}
            >
              {h.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
