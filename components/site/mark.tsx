import { cn } from "@/lib/utils"

/** The opngw mark, black on light and white on dark. */
export function Mark({ className }: { className?: string }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- static asset with a fixed size */}
      <img
        src="/brand/opngw-icon-black.png"
        alt=""
        width={707}
        height={448}
        className={cn("h-4 w-auto dark:hidden", className)}
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- static asset with a fixed size */}
      <img
        src="/brand/opngw-icon-white.png"
        alt=""
        width={707}
        height={448}
        className={cn("hidden h-4 w-auto dark:block", className)}
      />
    </>
  )
}
