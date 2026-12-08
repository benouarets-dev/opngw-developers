import { site } from "@/lib/site"

export function SiteFooter() {
  const { about, contentLicense, projectLicense } = site.footer
  return (
    <footer className="border-t bg-surface/50 site-gutter">
      <div className="rail-crosshairs relative rail-frame flex flex-col gap-3 px-5 py-7 text-[0.8125rem] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <p>
          {about.text}{" "}
          <a
            href={about.href}
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            {about.label}
          </a>
          {contentLicense ? `, licensed under ${contentLicense}` : ""}. The
          source is on{" "}
          <a
            href={site.contentRepo}
            className="font-medium text-foreground underline-offset-4 hover:underline"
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
