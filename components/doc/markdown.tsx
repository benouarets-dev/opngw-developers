import type { Root } from "hast"
import { toJsxRuntime, type Components } from "hast-util-to-jsx-runtime"
import Link from "next/link"
import { Children, isValidElement } from "react"
import { Fragment, jsx, jsxs } from "react/jsx-runtime"

import { Callout } from "./callout"
import { CodeBlock } from "./code-block"
import { CodeTabs } from "./code-tabs"
import { Diagram } from "./diagram"
import { Figure } from "./figure"

// Custom elements produced by lib/markdown.ts.
type Custom = {
  callout: { type?: string; children: React.ReactNode }
  "code-block": { title?: string; lang?: string; children: React.ReactNode }
  "code-tabs": { labels?: string; variant?: string; children: React.ReactNode }
  "mermaid-diagram": {
    svg: string
    width: number
    title: string
    description: string
  }
  "doc-figure": {
    light: string
    dark?: string
    alt: string
    caption?: string
    width?: number
    height?: number
  }
}

const components = {
  a: ({ href = "", children, ...props }: React.ComponentProps<"a">) =>
    href.startsWith("/") ? (
      <Link href={href} {...props}>
        {children}
      </Link>
    ) : (
      <a href={href} {...props}>
        {children}
      </a>
    ),
  table: (props: React.ComponentProps<"table">) => (
    <div className="table-wrap overflow-x-auto rounded-xl border">
      <table {...props} />
    </div>
  ),
  callout: ({ type, children }: Custom["callout"]) => (
    <Callout type={type}>{children}</Callout>
  ),
  "code-block": ({ title, lang, children }: Custom["code-block"]) => (
    <CodeBlock title={title} lang={lang}>
      {children}
    </CodeBlock>
  ),
  "mermaid-diagram": (props: Custom["mermaid-diagram"]) => (
    <Diagram {...props} />
  ),
  "doc-figure": ({ light, dark, ...props }: Custom["doc-figure"]) => (
    <Figure srcLight={light} srcDark={dark} {...props} />
  ),
  "code-tabs": ({ labels, variant, children }: Custom["code-tabs"]) => {
    const panels = Children.toArray(children).filter(isValidElement)
    const names = (labels ?? "").split("\u0000")
    return (
      <CodeTabs
        variant={variant}
        labels={names}
        panels={panels.map((panel, i) => (
          <CodeBlock
            key={i}
            inTabs
            title={(panel.props as { title?: string }).title}
          >
            {(panel.props as { children: React.ReactNode }).children}
          </CodeBlock>
        ))}
      />
    )
  },
} as unknown as Partial<Components>

/** Renders the hast tree of a page as React (server-side; only small islands are client code). */
export function Markdown({ tree }: { tree: Root }) {
  return toJsxRuntime(tree, { Fragment, jsx, jsxs, components })
}
