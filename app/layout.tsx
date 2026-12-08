import type { Metadata } from "next"
import { Geist, Geist_Mono, Schibsted_Grotesk } from "next/font/google"

import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import { ThemeProvider } from "@/components/site/theme-provider"
import { TooltipProvider } from "@/components/ui/tooltip"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

import "./globals.css"

const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" })
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" })
const display = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-schibsted",
})

export const metadata: Metadata = {
  metadataBase: new URL(site.baseUrl),
  title: { default: site.title, template: `%s – ${site.titleSuffix}` },
  description: site.description,
  openGraph: {
    type: "website",
    siteName: site.title,
    title: site.title,
    description: site.description,
    url: "/",
    locale: "en_US",
  },
  icons: {
    icon: [
      {
        url: "/brand/opngw-icon-black.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/brand/opngw-icon-white.png",
        media: "(prefers-color-scheme: dark)",
      },
    ],
  },
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "font-sans antialiased",
        sans.variable,
        mono.variable,
        display.variable
      )}
    >
      <body className="flex min-h-svh flex-col">
        <a
          href="#content"
          className="sr-only z-[60] border bg-background px-3 py-2 text-sm focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <ThemeProvider>
          <TooltipProvider>
            <SiteHeader />
            <div className="flex flex-1 flex-col site-gutter">
              <div id="content" className="rail-frame flex flex-1 flex-col">
                {children}
              </div>
            </div>
            <SiteFooter />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
