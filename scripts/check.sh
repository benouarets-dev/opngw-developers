#!/usr/bin/env bash
# All quality gates of opngw-developers: format, lint, typecheck, a full static build against the
# content repository, a link check of the export and a secret scan.
#
# The build goes to .next-check (NEXT_DIST_DIR), so a running `pnpm dev` keeps its .next.
# Site: OPNGW_SITE, developers (default) or strata (lib/site.ts); `OPNGW_SITE=strata
# scripts/check.sh` builds strata.opngw.com into .next-check-strata.
# Content: OPNGW_DOCS_DIR, default per site (../opngw-docs, ../opngw-strata/docs).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
step() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }

export OPNGW_SITE="${OPNGW_SITE:-developers}"
case "$OPNGW_SITE" in
  developers) DEFAULT_DOCS_DIR="../opngw-docs" DEFAULT_OUT=".next-check" ;;
  strata) DEFAULT_DOCS_DIR="../opngw-strata/docs" DEFAULT_OUT=".next-check-strata" ;;
  *) echo "check.sh: unknown OPNGW_SITE=$OPNGW_SITE (developers or strata)" >&2; exit 2 ;;
esac
export OPNGW_DOCS_DIR="${OPNGW_DOCS_DIR:-$DEFAULT_DOCS_DIR}"
OUT="${CHECK_OUT_DIR:-$DEFAULT_OUT}"

step "dependencies"
pnpm install --frozen-lockfile
step "format"
pnpm exec prettier --check "**/*.{ts,tsx,mjs}"
step "lint"
pnpm lint
step "typecheck"
pnpm typecheck
step "build ($OPNGW_SITE: static export of $OPNGW_DOCS_DIR into $OUT)"
NEXT_DIST_DIR="$OUT" pnpm build
step "links"
node scripts/check-links.mjs "$OUT"
if command -v gitleaks >/dev/null 2>&1; then
  step "secrets"
  gitleaks git --no-banner .
else
  printf '\033[1;33mgitleaks not installed: secret scan skipped\033[0m\n'
fi
step "cleanup"
rm -rf "$OUT"

printf '\n\033[1;32mAll gates green.\033[0m\n'
