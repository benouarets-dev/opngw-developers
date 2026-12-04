// The language convention: adjacent code blocks flagged `example` (```` ```ts example ````,
// ```` ```go example ````) form one example in several languages and render as language tabs.
// Groups whose `tab="…"` labels are all languages count as language tabs too. The reader's
// language is shared by every language tab group on every page and remembered.

const LABELS: Record<string, string> = {
  ts: "TypeScript",
  tsx: "TypeScript",
  typescript: "TypeScript",
  js: "JavaScript",
  jsx: "JavaScript",
  javascript: "JavaScript",
  go: "Go",
  py: "Python",
  python: "Python",
  rs: "Rust",
  rust: "Rust",
  cs: "C#",
  csharp: "C#",
  java: "Java",
  kotlin: "Kotlin",
  swift: "Swift",
  php: "PHP",
  ruby: "Ruby",
  sql: "SQL",
}

const NAMES = new Set(Object.values(LABELS))

/** The tab label of a code block's language, e.g. `ts` → "TypeScript". */
export function languageLabel(lang: string | null | undefined): string {
  const key = (lang ?? "").toLowerCase()
  return LABELS[key] ?? (key ? key[0].toUpperCase() + key.slice(1) : "Code")
}

/** Whether every label of a tab group names a programming language. */
export function isLanguageGroup(labels: string[]): boolean {
  return labels.length > 0 && labels.every((label) => NAMES.has(label))
}
