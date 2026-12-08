"use client"

import { Command as CommandPrimitive } from "cmdk"
import type MiniSearch from "minisearch"
import {
  BookOpenIcon,
  CornerDownLeftIcon,
  FileTextIcon,
  HashIcon,
  SearchIcon,
  XIcon,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import type { SearchDoc } from "@/lib/search"

type Result = SearchDoc & { score: number }
type QuickArea = { name: string; href: string; description: string }

let indexPromise: Promise<MiniSearch<SearchDoc>> | undefined

/** Loads MiniSearch and the prebuilt index once, on the first open of the dialog. */
function loadIndex() {
  indexPromise ??= Promise.all([
    import("minisearch"),
    import("@/lib/search-options"),
    fetch("/search.json").then((r) => {
      if (!r.ok) throw new Error(`search index: ${r.status}`)
      return r.text()
    }),
  ]).then(([{ default: MiniSearchClass }, { SEARCH_OPTIONS }, json]) =>
    MiniSearchClass.loadJSON<SearchDoc>(json, SEARCH_OPTIONS)
  )
  indexPromise.catch(() => (indexPromise = undefined))
  return indexPromise
}

/** ⌘K / Ctrl+K search over titles, headings and descriptions. */
export function Search({ areas = [] }: { areas?: QuickArea[] }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [index, setIndex] = useState<MiniSearch<SearchDoc> | undefined>(
    undefined
  )
  const [failed, setFailed] = useState(false)
  const router = useRouter()

  const openDialog = useCallback((value: boolean) => {
    setOpen(value)
    if (value) {
      loadIndex().then(setIndex, () => setFailed(true))
    } else {
      setQuery("")
    }
  }, [])

  // The shortcut is bound while the trigger is mounted (ref callback with cleanup, no effect).
  const bindShortcut = useCallback(
    (node: HTMLButtonElement | null) => {
      if (!node) return
      const onKeyDown = (event: KeyboardEvent) => {
        if (
          (event.key === "k" || event.key === "K") &&
          (event.metaKey || event.ctrlKey)
        ) {
          event.preventDefault()
          setOpen((current) => {
            const next = !current
            if (next) {
              loadIndex().then(setIndex, () => setFailed(true))
            } else {
              setQuery("")
            }
            return next
          })
        } else if (event.key === "/" && !isTyping(event.target)) {
          event.preventDefault()
          openDialog(true)
        }
      }
      document.addEventListener("keydown", onKeyDown)
      return () => document.removeEventListener("keydown", onKeyDown)
    },
    [openDialog]
  )

  const trimmed = query.trim()
  const results: Result[] =
    index && trimmed
      ? (index.search(trimmed) as unknown as Result[]).slice(0, 20)
      : []

  return (
    <>
      <Button
        ref={bindShortcut}
        variant="outline"
        onClick={() => openDialog(true)}
        aria-label="Search documentation"
        aria-keyshortcuts="Meta+K Control+K"
        className="h-8 w-8 justify-start gap-2 border bg-surface/60 px-0 font-normal text-muted-foreground shadow-none transition-colors hover:border-foreground/30 hover:bg-surface hover:text-foreground max-sm:justify-center sm:w-48 sm:px-2.5 xl:w-52"
      >
        <SearchIcon className="size-3.5 shrink-0 opacity-70" />
        <span className="hidden text-[0.8125rem] sm:inline">Search docs…</span>
        <kbd className="pointer-events-none ml-auto hidden h-5 shrink-0 items-center border bg-background px-1.5 font-mono text-[0.6875rem] font-medium text-muted-foreground select-none sm:inline-flex">
          ⌘K
        </kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={openDialog}
        title="Search documentation"
        description="Search page titles, headings and descriptions."
        className="top-[14vh] rounded-none! border bg-background p-0 shadow-[var(--shadow-panel)] ring-0 sm:max-w-xl"
      >
        <Command
          shouldFilter={false}
          className="rounded-none! bg-background p-0 text-foreground"
        >
          <div className="flex h-12 items-center gap-2.5 border-b px-4">
            <SearchIcon
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground"
            />
            <CommandPrimitive.Input
              placeholder="Search documentation…"
              value={query}
              onValueChange={setQuery}
              className="h-full w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="inline-flex size-6 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <XIcon className="size-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none hidden h-5 shrink-0 items-center border bg-surface px-1.5 font-mono text-[0.6875rem] text-muted-foreground select-none sm:inline-flex">
                ESC
              </kbd>
            )}
          </div>
          <CommandList className="max-h-[min(26rem,55vh)] p-1.5">
            {!trimmed && areas.length > 0 && (
              <CommandGroup
                heading="Sections"
                className="p-1 **:[[cmdk-group-heading]]:px-2.5 **:[[cmdk-group-heading]]:py-1.5 **:[[cmdk-group-heading]]:font-mono **:[[cmdk-group-heading]]:text-[0.6875rem] **:[[cmdk-group-heading]]:font-medium **:[[cmdk-group-heading]]:tracking-wider **:[[cmdk-group-heading]]:text-muted-foreground **:[[cmdk-group-heading]]:uppercase"
              >
                {areas.map((area) => (
                  <CommandItem
                    key={area.href}
                    value={area.href}
                    onSelect={() => {
                      openDialog(false)
                      router.push(area.href)
                    }}
                    className="items-center gap-3 rounded-none! px-2.5 py-2 data-selected:bg-surface [&>svg:last-child]:hidden"
                  >
                    <BookOpenIcon className="size-4 shrink-0 text-muted-foreground" />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate font-medium">{area.name}</span>
                      {area.description && (
                        <span className="truncate text-xs text-muted-foreground">
                          {area.description}
                        </span>
                      )}
                    </div>
                    <span className="ml-auto shrink-0 text-muted-foreground opacity-0 transition-opacity group-data-selected/command-item:opacity-70">
                      <CornerDownLeftIcon aria-hidden className="size-3.5" />
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {trimmed && (
              <CommandEmpty className="py-10 text-center text-sm text-muted-foreground">
                {failed
                  ? "The search index could not be loaded."
                  : index
                    ? `No results for “${trimmed}”.`
                    : "Loading search index…"}
              </CommandEmpty>
            )}
            {trimmed && results.length > 0 && (
              <CommandGroup
                heading="Results"
                className="p-1 **:[[cmdk-group-heading]]:px-2.5 **:[[cmdk-group-heading]]:py-1.5 **:[[cmdk-group-heading]]:font-mono **:[[cmdk-group-heading]]:text-[0.6875rem] **:[[cmdk-group-heading]]:font-medium **:[[cmdk-group-heading]]:tracking-wider **:[[cmdk-group-heading]]:text-muted-foreground **:[[cmdk-group-heading]]:uppercase"
              >
                {results.map((r) => (
                  <CommandItem
                    key={r.id}
                    value={r.id}
                    onSelect={() => {
                      openDialog(false)
                      router.push(r.url)
                    }}
                    className="items-center gap-3 rounded-none! px-2.5 py-2 data-selected:bg-surface [&>svg:last-child]:hidden"
                  >
                    {r.heading ? (
                      <HashIcon className="size-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <FileTextIcon className="size-4 shrink-0 text-muted-foreground" />
                    )}
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate font-medium">
                        {r.heading || r.title}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {r.heading
                          ? `${r.area} › ${r.title}`
                          : r.description || r.area}
                      </span>
                    </div>
                    <span className="ml-auto shrink-0 text-muted-foreground opacity-0 transition-opacity group-data-selected/command-item:opacity-70">
                      <CornerDownLeftIcon aria-hidden className="size-3.5" />
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
          <div className="flex items-center justify-between border-t bg-surface/50 px-4 py-2 font-mono text-[0.6875rem] text-muted-foreground">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <kbd className="border bg-background px-1 py-0.5 text-[0.625rem]">
                  ↑↓
                </kbd>
                Navigate
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="border bg-background px-1 py-0.5 text-[0.625rem]">
                  ↵
                </kbd>
                Open
              </span>
              <span className="inline-flex items-center gap-1">
                <kbd className="border bg-background px-1 py-0.5 text-[0.625rem]">
                  Esc
                </kbd>
                Close
              </span>
            </div>
            <span className="hidden sm:inline">
              {trimmed && index
                ? `${results.length} ${results.length === 1 ? "result" : "results"}`
                : "Press / to search"}
            </span>
          </div>
        </Command>
      </CommandDialog>
    </>
  )
}

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  )
}
