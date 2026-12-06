import { DiagramZoom } from "./diagram-zoom"

/**
 * A Mermaid diagram rendered on the server (lib/mermaid.ts): the SVG takes its colors from the
 * site tokens, so it follows the theme. Narrow screens scroll it sideways instead of shrinking it
 * below legibility; the zoom button opens it at full size.
 */
export function Diagram({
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
  return (
    <figure className="group/diagram relative flex flex-col overflow-hidden rounded-xl border">
      <DiagramZoom
        svg={svg}
        width={width}
        title={title}
        description={description}
      />
      <div
        className="mermaid-diagram overflow-x-auto overscroll-x-contain"
        tabIndex={0}
        role="region"
        aria-label={`${title} (scrollable)`}
      >
        <div
          className="mx-auto"
          style={{
            width: "100%",
            maxWidth: width,
            minWidth: Math.min(width, 560),
          }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
      <figcaption className="flex flex-col gap-0.5 border-t bg-muted/40 px-4 py-2.5 text-sm dark:bg-muted/20">
        <span className="font-medium">{title}</span>
        <span className="text-muted-foreground">{description}</span>
      </figcaption>
    </figure>
  )
}
