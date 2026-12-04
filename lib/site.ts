// The site this build serves, chosen at build time with OPNGW_SITE: one engine renders
// developers.opngw.com (from opngw-docs) and strata.opngw.com (from the docs/ folder of Strata).
// Everything that differs between the sites lives here; the content contract is the same.
import fs from "node:fs"
import path from "node:path"

export type SiteId = "developers" | "strata"

export interface HeaderLink {
  label: string
  href: string
  /** Short hint, used as the link title and on the home page. */
  description: string
}

export interface Site {
  id: SiteId
  /** Host name, shown above the home page title. */
  host: string
  /** Canonical origin, e.g. `https://developers.opngw.com`. */
  baseUrl: string
  /** Default document title and the home page H1. */
  title: string
  /** Suffix of page titles: `<page> – <titleSuffix>`. */
  titleSuffix: string
  description: string
  /** Lead paragraph of the home page. */
  lead: string
  /** Header and mobile navigation wordmark: `<strong> <muted>`. */
  wordmark: { strong: string; muted: string }
  /** GitHub repository that holds the content. */
  contentRepo: string
  /** Branch the edit and source links point to. */
  contentBranch: string
  /** Folder of the content inside `contentRepo` ("" for the repository root). */
  contentPath: string
  /** Label of the GitHub button in the header. */
  repoLabel: string
  /** Prominent links to the sibling site, in the header and on the home page. */
  headerLinks: HeaderLink[]
  /** Footer: what the documentation is about, its license note and the project license link. */
  footer: {
    about: { label: string; href: string; text: string }
    contentLicense?: string
    projectLicense: { label: string; href: string }
  }
  /** Content directories tried in order when OPNGW_DOCS_DIR is unset (relative to the repo). */
  defaultDocsDirs: string[]
}

const DEVELOPERS: Site = {
  id: "developers",
  host: "developers.opngw.com",
  baseUrl: "https://developers.opngw.com",
  title: "opngw documentation",
  titleSuffix: "opngw docs",
  description:
    "Documentation of opngw: build and deploy applications, run tenants and operate the gateway.",
  lead: "Put your APIs and applications behind one gateway and deploy them from a repository, on opngw.com or on your own servers. Pick where you want to start.",
  wordmark: { strong: "opngw", muted: "docs" },
  contentRepo: "https://github.com/benouarets-dev/opngw-docs",
  contentBranch: "main",
  contentPath: "",
  repoLabel: "Documentation on GitHub",
  headerLinks: [
    {
      label: "Strata",
      href: "https://strata.opngw.com",
      description:
        "Strata, the opngw ORM: schema as code, typed queries and migrations",
    },
  ],
  footer: {
    about: {
      label: "opngw",
      href: "https://opngw.com",
      text: "Documentation of",
    },
    contentLicense: "CC BY 4.0",
    projectLicense: {
      label: "opngw is AGPL-3.0-only",
      href: "https://github.com/benouarets-dev/opngw",
    },
  },
  defaultDocsDirs: ["../opngw-docs"],
}

const STRATA: Site = {
  id: "strata",
  host: "strata.opngw.com",
  baseUrl: "https://strata.opngw.com",
  title: "Strata documentation",
  titleSuffix: "Strata docs",
  description:
    "Documentation of Strata, the opngw ORM: schema as code, typed queries and SQL migrations for SQLite and PostgreSQL.",
  lead: "Describe your tables once in TypeScript, query them with types on SQLite and PostgreSQL, generate migrations and share the schema with Go services. Pick where you want to start.",
  wordmark: { strong: "Strata", muted: "docs" },
  contentRepo: "https://github.com/benouarets-dev/opngw-strata",
  contentBranch: "main",
  contentPath: "docs",
  repoLabel: "Strata on GitHub",
  headerLinks: [
    {
      label: "opngw docs",
      href: "https://developers.opngw.com",
      description: "The opngw documentation: applications, data services, SDK",
    },
  ],
  footer: {
    about: {
      label: "Strata",
      href: "https://github.com/benouarets-dev/opngw-strata",
      text: "Documentation of",
    },
    projectLicense: {
      label: "Strata is AGPL-3.0-only",
      href: "https://github.com/benouarets-dev/opngw-strata",
    },
  },
  defaultDocsDirs: ["../opngw-strata/docs"],
}

export const SITES: Record<SiteId, Site> = {
  developers: DEVELOPERS,
  strata: STRATA,
}

function selectSite(): Site {
  const id = process.env.OPNGW_SITE || "developers"
  if (!(id in SITES)) {
    throw new Error(
      `OPNGW_SITE=${id} is unknown; use one of ${Object.keys(SITES).join(", ")}`
    )
  }
  return SITES[id as SiteId]
}

/** The site of this build (`OPNGW_SITE`, default `developers`). */
export const site: Site = selectSite()

/** Default content directory of the site: the first existing of `defaultDocsDirs`. */
export function defaultDocsDir(cwd: string): string {
  const dirs = site.defaultDocsDirs
  return dirs.find((dir) => fs.existsSync(path.resolve(cwd, dir))) ?? dirs[0]
}

/** Path of a content file inside its GitHub repository. */
function repoPath(file: string): string | undefined {
  const joined = path.posix.normalize(
    path.posix.join(site.contentPath || ".", file)
  )
  return joined.startsWith("..") ? undefined : joined
}

/** "Edit on GitHub" URL of a content file (path relative to the content root). */
export function editUrl(file: string): string {
  return `${site.contentRepo}/edit/${site.contentBranch}/${repoPath(file) ?? file}`
}

/**
 * GitHub URL of a file relative to the content root; files above the content folder (e.g. the
 * repository README next to docs/) resolve within the repository. `undefined` outside it.
 */
export function sourceUrl(file: string): string | undefined {
  const rel = repoPath(file)
  return rel === undefined
    ? undefined
    : `${site.contentRepo}/blob/${site.contentBranch}/${rel}`
}
