"use client"

import { ThemeProvider as NextThemesProvider } from "next-themes"

/** Light, dark or the system's choice, stored by next-themes as a class on <html>. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  )
}
