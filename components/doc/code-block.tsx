import { cn } from "@/lib/utils"

import { CopyButton } from "./copy-button"

/** A highlighted code block (Shiki output from the build) with an optional file name. */
export function CodeBlock({
  title,
  lang,
  inTabs = false,
  children,
}: {
  title?: string
  lang?: string
  inTabs?: boolean
  children: React.ReactNode
}) {
  return (
    <figure
      data-code-block=""
      data-lang={lang}
      className={cn(
        "group/code relative overflow-hidden text-sm",
        !inTabs && "rounded-xl border bg-muted/40 dark:bg-muted/20"
      )}
    >
      {title && (
        <figcaption className="flex h-10 items-center border-b px-4 font-mono text-xs text-muted-foreground">
          {title}
        </figcaption>
      )}
      <CopyButton
        className={cn("absolute right-2 z-10", title ? "top-1.5" : "top-2")}
      />
      <div className="code max-h-[32rem] overflow-auto">{children}</div>
    </figure>
  )
}
