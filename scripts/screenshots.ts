// Captures the console screenshots of opngw-docs from the composed blocks of ui.opngw.com: the
// real console UI with mock data, so no sign-in and no real data are involved.
//
//   pnpm screenshots                      # every shot of scripts/screenshots.json
//   pnpm screenshots log-explorer         # only these names
//
// Each shot is taken in the light and the dark theme at the configured viewport and device scale,
// cropped to its selector (or clip), and written as WebP to
// $OPNGW_DOCS_DIR/assets/screenshots/<area>/<name>-{light,dark}.webp.
//
// Needs the ui.opngw.com dev server (SCREENSHOTS_BASE, default from the JSON file) and Google
// Chrome (PLAYWRIGHT_CHANNEL, default `chrome`; set it to `chromium` for Playwright's own build).
import fs from "node:fs"
import path from "node:path"

import { chromium, type Page } from "playwright"
import sharp from "sharp"

interface Shot {
  area: string
  name: string
  url: string
  selector?: string
  clip?: { x: number; y: number; width: number; height: number }
  viewport?: { width: number; height: number }
  pending?: string
}

interface Config {
  base: string
  viewport: { width: number; height: number }
  scale: number
  shots: Shot[]
}

const THEMES = ["light", "dark"] as const

const root = path.resolve(import.meta.dirname, "..")
const config = JSON.parse(
  fs.readFileSync(path.join(root, "scripts/screenshots.json"), "utf8")
) as Config
const base = process.env.SCREENSHOTS_BASE ?? config.base
const docs = path.resolve(root, process.env.OPNGW_DOCS_DIR ?? "../opngw-docs")
const only = process.argv.slice(2)
const shots = config.shots.filter(
  (s) => only.length === 0 || only.includes(s.name)
)

async function capture(page: Page, shot: Shot): Promise<Buffer> {
  await page.goto(base + shot.url, { waitUntil: "networkidle" })
  await page.evaluate(() => document.fonts.ready)
  if (shot.selector) {
    const element = page.locator(shot.selector).first()
    await element.waitFor({ state: "visible" })
    return element.screenshot({ animations: "disabled", caret: "hide" })
  }
  return page.screenshot({
    animations: "disabled",
    caret: "hide",
    clip: shot.clip,
  })
}

async function main() {
  const browser = await chromium.launch({
    channel: process.env.PLAYWRIGHT_CHANNEL ?? "chrome",
  })
  const pending: Shot[] = []
  let written = 0
  try {
    for (const shot of shots) {
      if (shot.pending) {
        const res = await fetch(base + shot.url).catch(() => undefined)
        if (res?.ok)
          console.warn(
            `! ${shot.name}: ${shot.url} exists now; remove "pending" to capture it`
          )
        pending.push(shot)
        continue
      }
      const dir = path.join(docs, "assets/screenshots", shot.area)
      fs.mkdirSync(dir, { recursive: true })
      for (const theme of THEMES) {
        const context = await browser.newContext({
          viewport: shot.viewport ?? config.viewport,
          deviceScaleFactor: config.scale,
          colorScheme: theme,
          reducedMotion: "reduce",
        })
        // next-themes reads the stored choice before the first paint.
        await context.addInitScript((t) => {
          try {
            localStorage.setItem("theme", t)
          } catch {}
        }, theme)
        const page = await context.newPage()
        const png = await capture(page, shot)
        await context.close()
        const file = path.join(dir, `${shot.name}-${theme}.webp`)
        await sharp(png).webp({ quality: 80, effort: 6 }).toFile(file)
        const kb = Math.round(fs.statSync(file).size / 1024)
        console.log(`✓ ${path.relative(docs, file)} (${kb} KB)`)
        written++
      }
    }
  } finally {
    await browser.close()
  }
  console.log(`\n${written} file(s) written to ${docs}`)
  if (pending.length) {
    console.log("pending (no block yet):")
    for (const s of pending)
      console.log(`  - ${s.area}/${s.name}: ${s.pending}`)
  }
}

await main()
