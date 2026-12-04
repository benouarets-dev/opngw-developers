// The package-manager convention: a fenced block whose info string is `sh npm` holds npm (or
// pnpm, yarn, bun) commands and renders as pnpm / npm / yarn / bun tabs with converted commands.

export const PACKAGE_MANAGERS = ["pnpm", "npm", "yarn", "bun"] as const
export type PackageManager = (typeof PACKAGE_MANAGERS)[number]

type Intent =
  | { kind: "install" }
  | { kind: "add"; dev: boolean; global: boolean; args: string[] }
  | { kind: "remove"; args: string[] }
  | { kind: "exec"; args: string[] }
  | { kind: "create"; args: string[] }
  | { kind: "run"; script: string; args: string[] }
  | { kind: "other"; line: string }

const DEV = new Set(["-D", "--save-dev", "--dev", "-d"])
const GLOBAL = new Set(["-g", "--global"])
const NOISE = new Set(["--save", "-S"])

function parse(line: string): Intent {
  const tokens = line.trim().split(/\s+/)
  const [tool, sub, ...rest] = tokens
  if (tool === "npx" || tool === "bunx")
    return { kind: "exec", args: tokens.slice(1) }
  if (!["npm", "pnpm", "yarn", "bun"].includes(tool))
    return { kind: "other", line }
  if (tool === "yarn" && sub === undefined) return { kind: "install" }
  if (tool === "yarn" && sub === "global" && rest[0] === "add") {
    return { kind: "add", dev: false, global: true, args: rest.slice(1) }
  }
  if (tool === "pnpm" && sub === "dlx") return { kind: "exec", args: rest }
  if (tool === "yarn" && sub === "dlx") return { kind: "exec", args: rest }
  if (tool === "npm" && sub === "exec")
    return { kind: "exec", args: rest.filter((t) => t !== "--") }
  switch (sub) {
    case "install":
    case "i":
    case "add": {
      const pkgs = rest.filter(
        (t) => !DEV.has(t) && !GLOBAL.has(t) && !NOISE.has(t)
      )
      if (pkgs.length === 0 && !rest.some((t) => GLOBAL.has(t)))
        return { kind: "install" }
      return {
        kind: "add",
        dev: rest.some((t) => DEV.has(t)),
        global: rest.some((t) => GLOBAL.has(t)),
        args: pkgs,
      }
    }
    case "uninstall":
    case "remove":
    case "rm":
    case "un":
      return { kind: "remove", args: rest }
    case "create":
    case "init":
      return rest.length
        ? { kind: "create", args: rest }
        : { kind: "other", line }
    case "run":
      return { kind: "run", script: rest[0] ?? "", args: rest.slice(1) }
    default:
      return { kind: "other", line }
  }
}

function render(intent: Intent, pm: PackageManager): string {
  const join = (...parts: (string | false | undefined)[]) =>
    parts.filter(Boolean).join(" ")
  switch (intent.kind) {
    case "install":
      return pm === "yarn" ? "yarn" : `${pm} install`
    case "add": {
      const args = intent.args.join(" ")
      if (intent.global) {
        if (pm === "npm") return join("npm install -g", args)
        if (pm === "yarn") return join("yarn global add", args)
        return join(pm, "add -g", args)
      }
      if (pm === "npm") return join("npm install", intent.dev && "-D", args)
      return join(pm, "add", intent.dev && (pm === "bun" ? "-d" : "-D"), args)
    }
    case "remove":
      return join(
        pm === "npm" ? "npm uninstall" : `${pm} remove`,
        intent.args.join(" ")
      )
    case "exec": {
      const args = intent.args.join(" ")
      if (pm === "npm") return join("npx", args)
      if (pm === "bun") return join("bunx", args)
      return join(pm, "dlx", args)
    }
    case "create":
      return join(pm, "create", intent.args.join(" "))
    case "run": {
      const args = intent.args.filter((t) => t !== "--")
      if (pm === "npm")
        return join(
          "npm run",
          intent.script,
          args.length > 0 && "--",
          args.join(" ")
        )
      return join(
        pm,
        pm === "bun" ? "run" : undefined,
        intent.script,
        args.join(" ")
      )
    }
    case "other":
      return intent.line
  }
}

/** One command per package manager for a block of npm-style commands (line by line). */
export function convertCommands(
  source: string
): Record<PackageManager, string> {
  const lines = source.replace(/\n$/, "").split("\n")
  const out = {} as Record<PackageManager, string>
  for (const pm of PACKAGE_MANAGERS) {
    out[pm] = lines
      .map((line) => {
        if (!line.trim() || line.trim().startsWith("#")) return line
        const indent = /^\s*/.exec(line)![0]
        return indent + render(parse(line), pm)
      })
      .join("\n")
  }
  return out
}
