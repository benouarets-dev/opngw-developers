import { site } from "@/lib/site"

export function SiteFooter() {
  const { about, contentLicense, projectLicense } = site.footer
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-screen-2xl flex-col gap-1 px-4 py-6 text-sm text-muted-foreground md:flex-row md:justify-between md:px-6">
        <p>
          {about.text}{" "}
          <a
            href={about.href}
            className="font-medium underline-offset-4 hover:underline"
          >
            {about.label}
          </a>
          {contentLicense ? `, licensed under ${contentLicense}` : ""}. The
          source is on{" "}
          <a
            href={site.contentRepo}
            className="font-medium underline-offset-4 hover:underline"
          >
            GitHub
          </a>
          .
        </p>
        <p>
          <a
            href={projectLicense.href}
            className="underline-offset-4 hover:underline"
          >
            {projectLicense.label}
          </a>
        </p>
      </div>
    </footer>
  )
}
