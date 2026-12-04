import { ChevronRightIcon, PencilIcon } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"

import { Markdown } from "@/components/doc/markdown"
import { DocsSidebar } from "@/components/site/docs-sidebar"
import { OnThisPage } from "@/components/site/on-this-page"
import { Pager } from "@/components/site/pager"
import { Badge } from "@/components/ui/badge"
import { SidebarProvider } from "@/components/ui/sidebar"
import {
  flattenToc,
  getArea,
  getContent,
  getPage,
  groupsOf,
  sectionsOf,
} from "@/lib/content"
import { getRenderedPage } from "@/lib/markdown"
import { editUrl, site } from "@/lib/site"

type Props = { params: Promise<{ slug: string[] }> }

export const dynamicParams = false

export function generateStaticParams() {
  return [...getContent().pages.keys()]
    .filter((route) => route !== "")
    .map((route) => ({ slug: route.split("/") }))
}

function routeOf(slug: string[]) {
  return slug.map(decodeURIComponent).join("/")
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = getPage(routeOf((await params).slug))
  if (!page) return {}
  return {
    title: page.meta.title,
    description: page.meta.description,
    keywords: page.meta.tags,
    openGraph: {
      type: "article",
      siteName: site.title,
      title: page.meta.title,
      description: page.meta.description,
      url: `/${page.route}`,
      locale: "en_US",
    },
  }
}

const AUDIENCE_LABEL: Record<string, string> = {
  developers: "Developers",
  administrators: "Administrators",
  operators: "Operators",
}

export default async function DocPage({ params }: Props) {
  const route = routeOf((await params).slug)
  const page = getPage(route)
  if (!page) notFound()
  const area = getArea(page.area)
  const href = `/${route}`
  const { tree, headings } = await getRenderedPage(page)

  const order = area ? flattenToc(area.toc) : []
  const i = order.findIndex((p) => p.route === href)
  const prev = i > 0 ? order[i - 1] : undefined
  const next = i >= 0 ? order[i + 1] : undefined
  const crumbs = [
    ...(area && href !== area.href
      ? [{ name: area.name, href: area.href }]
      : []),
    ...((area && groupsOf(area.toc, href)) ?? []).map((name) => ({
      name,
      href: undefined,
    })),
  ]

  return (
    <SidebarProvider className="mx-auto min-h-0 max-w-screen-2xl items-start">
      {area && (
        <DocsSidebar sections={sectionsOf(area)} label={`${area.name} pages`} />
      )}
      <main className="flex min-w-0 flex-1">
        <div className="flex min-w-0 flex-1 gap-10 px-4 py-8 md:px-8 lg:py-10 xl:gap-14">
          <article className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-8">
            <header className="flex flex-col gap-3">
              {crumbs.length > 0 && (
                <nav aria-label="Breadcrumb">
                  <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
                    {crumbs.map((c, n) => (
                      <li
                        key={`${c.name}-${n}`}
                        className="flex items-center gap-1"
                      >
                        {n > 0 && (
                          <ChevronRightIcon aria-hidden className="size-3.5" />
                        )}
                        {c.href ? (
                          <Link href={c.href} className="hover:text-foreground">
                            {c.name}
                          </Link>
                        ) : (
                          <span>{c.name}</span>
                        )}
                      </li>
                    ))}
                  </ol>
                </nav>
              )}
              <h1 className="text-3xl font-semibold tracking-tight text-balance">
                {page.meta.title}
              </h1>
              {page.meta.description && (
                <p className="text-base text-pretty text-muted-foreground">
                  {page.meta.description}
                </p>
              )}
              {page.meta.audience.length > 0 && (
                <div className="flex flex-wrap gap-1.5" aria-label="Audience">
                  {page.meta.audience.map((a) => (
                    <Badge key={a} variant="secondary">
                      {AUDIENCE_LABEL[a] ?? a}
                    </Badge>
                  ))}
                </div>
              )}
            </header>
            <div className="docs">
              <Markdown tree={tree} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              <a
                href={editUrl(page.file)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-foreground"
              >
                <PencilIcon aria-hidden className="size-3.5" />
                Edit this page on GitHub
              </a>
              {page.meta.updated && (
                <p>
                  Last updated{" "}
                  <time dateTime={page.meta.updated}>
                    {formatDate(page.meta.updated)}
                  </time>
                </p>
              )}
            </div>
            <Pager prev={prev} next={next} />
          </article>
          <aside className="sticky top-14 hidden h-[calc(100svh-3.5rem)] w-56 shrink-0 self-start overflow-y-auto py-2 xl:block">
            <OnThisPage headings={headings} />
          </aside>
        </div>
      </main>
    </SidebarProvider>
  )
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`))
}
