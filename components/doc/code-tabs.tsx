"use client"

import { useSyncExternalStore } from "react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

// The chosen package manager is shared by every package-manager tab group and kept in
// localStorage (an external store read with useSyncExternalStore, no effect).
const KEY = "opngw-docs:package-manager"
const listeners = new Set<() => void>()
let memory: string | null = null

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => event.key === KEY && listener()
  window.addEventListener("storage", onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}
function read(): string | null {
  try {
    return localStorage.getItem(KEY) ?? memory
  } catch {
    return memory
  }
}
function write(value: string) {
  memory = value
  try {
    localStorage.setItem(KEY, value)
  } catch {
    // Storage blocked: keep the choice for this page view only.
  }
  listeners.forEach((l) => l())
}

/** A code tab group (as InstallTabs on ui.opngw.com): `tab="…"` blocks or package managers. */
export function CodeTabs({
  labels,
  panels,
  variant = "code",
}: {
  labels: string[]
  panels: React.ReactNode[]
  variant?: string
}) {
  const shared = variant === "package-manager"
  const stored = useSyncExternalStore(subscribe, read, () => null)
  const controlled = shared
    ? {
        value: stored && labels.includes(stored) ? stored : labels[0],
        onValueChange: (next: unknown) => write(String(next)),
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
          aria-label={shared ? "Package manager" : "Variant"}
          className="h-10"
        >
          {labels.map((label) => (
            <TabsTrigger
              key={label}
              value={label}
              className={cn("px-2 text-xs", shared && "font-mono")}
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
