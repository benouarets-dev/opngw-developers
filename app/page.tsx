import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  BookOpenIcon,
  CodeIcon,
  RocketIcon,
  ServerIcon,
  ShieldCheckIcon,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"

import { getContent } from "@/lib/content"
import { site } from "@/lib/site"

const ICONS: Record<string, LucideIcon> = {
  "get-started": RocketIcon,
  developers: CodeIcon,
  administrators: ShieldCheckIcon,
  "self-hosting": ServerIcon,
  reference: BookOpenIcon,
}

export default function Home() {
  const { areas } = getContent()
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-14 md:px-6 md:py-20">
      <header className="flex max-w-2xl flex-col gap-4">
        <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
          {site.host}
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-balance md:text-5xl">
          {site.title}
        </h1>
        <p className="text-lg text-pretty text-muted-foreground">{site.lead}</p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {areas.map((area) => {
          const Icon = ICONS[area.slug] ?? BookOpenIcon
          return (
            <li key={area.slug}>
              <Link
                href={area.href}
                className="group flex h-full flex-col gap-3 rounded-xl border bg-card p-5 transition-colors outline-none hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="flex size-9 items-center justify-center rounded-lg border bg-background">
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  {area.name}
                  <ArrowRightIcon
                    aria-hidden
                    className="size-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100"
                  />
                </span>
                <span className="text-sm text-pretty text-muted-foreground">
                  {area.description}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
      {site.headerLinks.length > 0 && (
        <ul className="flex flex-col gap-3" aria-label="Related sites">
          {site.headerLinks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="group flex flex-col gap-1 rounded-xl border border-dashed p-5 transition-colors outline-none hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <span className="flex items-center gap-1.5 font-medium">
                  {link.label}
                  <ArrowUpRightIcon aria-hidden className="size-4" />
                </span>
                <span className="text-sm text-pretty text-muted-foreground">
                  {link.description}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
