"use client"

import { useSyncExternalStore } from "react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

// The chosen package manager and the chosen programming language are each shared by every tab
// group of their kind and kept in localStorage (external stores read with useSyncExternalStore,
// no effect).
type Store = {
  subscribe: (listener: () => void) => () => void
  read: () => string | null
  write: (value: string) => void
}

function store(key: string): Store {
  const listeners = new Set<() => void>()
  let memory: string | null = null
  return {
    subscribe(listener) {
      listeners.add(listener)
      const onStorage = (event: StorageEvent) => event.key === key && listener()
      window.addEventListener("storage", onStorage)
      return () => {
        listeners.delete(listener)
        window.removeEventListener("storage", onStorage)
      }
    },
    read() {
      try {
        return localStorage.getItem(key) ?? memory
      } catch {
        return memory
      }
    },
    write(value) {
      memory = value
      try {
        localStorage.setItem(key, value)
      } catch {
        // Storage blocked: keep the choice for this page view only.
      }
      listeners.forEach((l) => l())
    },
  }
}

const STORES: Record<string, Store> = {
  "package-manager": store("opngw-docs:package-manager"),
  language: store("opngw-docs:language"),
}
const NONE: Store = {
  subscribe: () => () => {},
  read: () => null,
  write: () => {},
}

/**
 * A code tab group (as InstallTabs on ui.opngw.com): `tab="…"` blocks, one example in several
 * languages, or package managers.
 */
export function CodeTabs({
  labels,
  panels,
  variant = "code",
}: {
  labels: string[]
  panels: React.ReactNode[]
  variant?: string
}) {
  const shared = STORES[variant] ?? NONE
  const stored = useSyncExternalStore(shared.subscribe, shared.read, () => null)
  const controlled =
    shared !== NONE
      ? {
          value: stored && labels.includes(stored) ? stored : labels[0],
          onValueChange: (next: unknown) => shared.write(String(next)),
        }
      : { defaultValue: labels[0] }
  return (
    <Tabs
      {...controlled}
      className="gap-0 overflow-hidden rounded-xl border bg-muted/40 dark:bg-muted/20"
    >
      <div className="flex items-center gap-2 border-b px-2">
        <TabsList
          variant="line"
          aria-label={
            variant === "package-manager"
              ? "Package manager"
              : variant === "language"
                ? "Language"
                : "Variant"
          }
          className="h-10"
        >
          {labels.map((label) => (
            <TabsTrigger
              key={label}
              value={label}
              className={cn(
                "px-2 text-xs",
                variant === "package-manager" && "font-mono"
              )}
            >
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {panels.map((panel, i) => (
        <TabsContent key={labels[i]} value={labels[i]} className="relative">
          {panel}
        </TabsContent>
      ))}
    </Tabs>
  )
}
