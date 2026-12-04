import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react"
import Link from "next/link"

import { cn } from "@/lib/utils"

type PagerLink = { name: string; route: string }

function PagerCard({
  link,
  direction,
}: {
  link: PagerLink
  direction: "prev" | "next"
}) {
  const next = direction === "next"
  const Icon = next ? ArrowRightIcon : ArrowLeftIcon
  return (
    <Link
      href={link.route}
      rel={direction}
      className={cn(
        "group flex min-w-0 flex-1 flex-col gap-1 rounded-xl border px-4 py-3 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 sm:max-w-[50%]",
        next ? "items-end text-right" : "items-start"
      )}
    >
      <span className="flex items-center gap-1 text-xs text-muted-foreground">
        {!next && <Icon className="size-3.5" aria-hidden />}
        {next ? "Next" : "Previous"}
        {next && <Icon className="size-3.5" aria-hidden />}
      </span>
      <span className="max-w-full truncate font-medium">{link.name}</span>
    </Link>
  )
}

/**
 * "Previous" and "Next" at the end of a docs page, in sidebar order within the area: the pager of
 * ui.opngw.com (components/site/pager.tsx there).
 */
export function Pager({ prev, next }: { prev?: PagerLink; next?: PagerLink }) {
  if (!prev && !next) return null
  return (
    <nav
      aria-label="Previous and next page"
      className="flex gap-4 border-t pt-6"
    >
      {prev ? (
        <PagerCard link={prev} direction="prev" />
      ) : (
        <span className="flex-1" />
      )}
      {next ? (
        <PagerCard link={next} direction="next" />
      ) : (
        <span className="flex-1" />
      )}
    </nav>
  )
}
