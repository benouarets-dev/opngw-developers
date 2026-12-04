import Link from "next/link"

import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-4 px-4 py-24">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">
        This page does not exist or has moved. Search with{" "}
        <kbd className="font-mono">⌘K</kbd> or start from the overview.
      </p>
      <Button nativeButton={false} render={<Link href="/" />}>
        Back to the documentation
      </Button>
    </main>
  )
}
