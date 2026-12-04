"use client"

import { CheckIcon, CopyIcon } from "lucide-react"
import { useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Copies the text of the code block it sits in; the code is read on click, not duplicated. */
export function CopyButton({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={copied ? "Copied" : "Copy code"}
      className={cn("text-muted-foreground", className)}
      onClick={async (event) => {
        const pre = event.currentTarget
          .closest("[data-code-block]")
          ?.querySelector("pre")
        if (!pre) return
        await navigator.clipboard.writeText(pre.textContent ?? "")
        setCopied(true)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setCopied(false), 1500)
      }}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </Button>
  )
}
