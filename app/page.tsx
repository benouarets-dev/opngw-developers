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
    <main className="flex flex-col">
      <header className="relative overflow-hidden border-b">
        <div
          aria-hidden
          className="bg-arch-grid mask-radial-fade pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden
          className="bg-hero-glow pointer-events-none absolute inset-0"
        />
        <div className="relative flex flex-col items-center gap-6 px-5 py-16 text-center sm:px-8 sm:py-24 lg:py-28">
          <p className="border bg-background/90 px-3 py-1 font-mono text-xs text-muted-foreground">
            {site.host}
          </p>
          <h1 className="max-w-4xl text-[2.75rem] leading-[0.98] font-semibold tracking-[-0.048em] sm:text-6xl lg:text-7xl">
            {site.title}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
            {site.lead}
          </p>
        </div>
      </header>
      <div className="flex flex-col gap-8 px-5 py-12 sm:px-6 lg:px-8 lg:py-16">
        <ul
          aria-label="Documentation sections"
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {areas.map((area) => {
            const Icon = ICONS[area.slug] ?? BookOpenIcon
            return (
              <li key={area.slug}>
                <Link
                  href={area.href}
                  className="group flex h-full flex-col gap-4 border bg-card p-5 transition-colors hover:border-foreground/35 hover:bg-surface"
                >
                  <span className="flex size-9 items-center justify-center border bg-surface">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
                    {area.name}
                    <ArrowRightIcon
                      aria-hidden
                      className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                    />
                  </span>
                  <span className="text-sm leading-relaxed text-pretty text-muted-foreground">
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
                  className="flex flex-col gap-2 border bg-surface/50 p-5 transition-colors hover:border-foreground/35 hover:bg-surface sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <span className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight">
                    {link.label}
                    <ArrowUpRightIcon aria-hidden className="size-4" />
                  </span>
                  <span className="text-sm leading-relaxed text-pretty text-muted-foreground">
                    {link.description}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
