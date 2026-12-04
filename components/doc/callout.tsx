import {
  CircleAlertIcon,
  InfoIcon,
  LightbulbIcon,
  MessageSquareWarningIcon,
  OctagonAlertIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"

const CALLOUTS = {
  note: {
    label: "Note",
    Icon: InfoIcon,
    className: "[&_[data-icon]]:text-info",
  },
  tip: {
    label: "Tip",
    Icon: LightbulbIcon,
    className: "[&_[data-icon]]:text-success",
  },
  important: {
    label: "Important",
    Icon: MessageSquareWarningIcon,
    className: "[&_[data-icon]]:text-foreground",
  },
  warning: {
    label: "Warning",
    Icon: CircleAlertIcon,
    className: "[&_[data-icon]]:text-warning",
  },
  caution: {
    label: "Caution",
    Icon: OctagonAlertIcon,
    className: "[&_[data-icon]]:text-destructive",
  },
} as const

/** GitHub-style callout: `> [!NOTE]`, TIP, IMPORTANT, WARNING or CAUTION. */
export function Callout({
  type,
  children,
}: {
  type?: string
  children: React.ReactNode
}) {
  const callout =
    CALLOUTS[(type ?? "note") as keyof typeof CALLOUTS] ?? CALLOUTS.note
  const { Icon } = callout
  return (
    <aside
      data-callout={type}
      className={cn(
        "callout flex gap-3 rounded-xl border bg-muted/40 px-4 py-3 text-sm dark:bg-muted/20",
        callout.className
      )}
    >
      <Icon data-icon="" aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-sm font-medium">{callout.label}</p>
        <div className="callout-body flex flex-col gap-3 text-sm leading-6">
          {children}
        </div>
      </div>
    </aside>
  )
}
