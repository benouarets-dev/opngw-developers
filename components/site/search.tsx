"use client"

import type MiniSearch from "minisearch"
import { FileTextIcon, HashIcon, SearchIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useCallback, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import type { SearchDoc } from "@/lib/search"

type Result = SearchDoc & { score: number }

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
export function Search() {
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
          openDialog(true)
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

  const results: Result[] =
    index && query.trim()
      ? (index.search(query) as unknown as Result[]).slice(0, 20)
      : []

  return (
    <>
      <Button
        ref={bindShortcut}
        variant="outline"
        onClick={() => openDialog(true)}
        aria-label="Search documentation"
        aria-keyshortcuts="Meta+K Control+K"
        className="h-8 w-8 justify-start gap-2 px-0 font-normal text-muted-foreground max-sm:justify-center sm:w-52 sm:px-2.5 lg:w-64"
      >
        <SearchIcon />
        <span className="hidden sm:inline">Search docs…</span>
        <KbdGroup className="ml-auto hidden sm:flex">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={openDialog}
        title="Search documentation"
        description="Search page titles, headings and descriptions."
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search docs…"
            value={query}
            onValueChange={setQuery}
          />
          <CommandList className="max-h-96">
            {query.trim() && (
              <CommandEmpty>
                {failed
                  ? "The search index could not be loaded."
                  : index
                    ? "No results."
                    : "Loading…"}
              </CommandEmpty>
            )}
            {results.length > 0 && (
              <CommandGroup heading="Results">
                {results.map((r) => (
                  <CommandItem
                    key={r.id}
                    value={r.id}
                    onSelect={() => {
                      openDialog(false)
                      router.push(r.url)
                    }}
                    className="items-start"
                  >
                    {r.heading ? (
                      <HashIcon className="mt-0.5 text-muted-foreground" />
                    ) : (
                      <FileTextIcon className="mt-0.5 text-muted-foreground" />
                    )}
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate">{r.heading || r.title}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {r.heading
                          ? `${r.area} › ${r.title}`
                          : r.description || r.area}
                      </span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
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
