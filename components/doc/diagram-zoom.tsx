"use client"

import { Maximize2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

/** Opens a diagram in a dialog that fills the screen, scrollable in both directions. */
export function DiagramZoom({
  svg,
  width,
  title,
  description,
}: {
  svg: string
  width: number
  title: string
  description: string
}) {
  // The copy in the dialog needs its own ids: the SVG's markers and title are referenced by id.
  const copy = svg.replace(/mermaid-([0-9a-f]{10})/g, "zoom-mermaid-$1")
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Enlarge diagram: ${title}`}
            className="absolute top-2 right-2 z-10 bg-background/80 text-muted-foreground backdrop-blur-sm"
          />
        }
      >
        <Maximize2Icon />
      </DialogTrigger>
      <DialogContent className="flex h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-none flex-col sm:max-w-none">
        <div className="pr-10">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">
            {description}
          </DialogDescription>
        </div>
        <div className="mermaid-diagram min-h-0 flex-1 overflow-auto">
          <div
            className="m-auto"
            style={{ width: Math.max(width, 640) }}
            dangerouslySetInnerHTML={{ __html: copy }}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
