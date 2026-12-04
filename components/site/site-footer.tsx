import { DOCS_REPO } from "@/lib/content"

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-screen-2xl flex-col gap-1 px-4 py-6 text-sm text-muted-foreground md:flex-row md:justify-between md:px-6">
        <p>
          Documentation of{" "}
          <a
            href="https://opngw.com"
            className="font-medium underline-offset-4 hover:underline"
          >
            opngw
          </a>
          , licensed under CC BY 4.0. The source is on{" "}
          <a
            href={DOCS_REPO}
            className="font-medium underline-offset-4 hover:underline"
          >
            GitHub
          </a>
          .
        </p>
        <p>
          <a
            href="https://github.com/benouarets-dev/opngw"
            className="underline-offset-4 hover:underline"
          >
            opngw is AGPL-3.0-only
          </a>
        </p>
      </div>
    </footer>
  )
}
