#!/usr/bin/env bash
# All quality gates of opngw-developers: format, lint, typecheck, a full static build against the
# content repository, a link check of the export and a secret scan.
#
# The build goes to .next-check (NEXT_DIST_DIR), so a running `pnpm dev` keeps its .next.
# Content: OPNGW_DOCS_DIR, default ../opngw-docs.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
step() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }

export OPNGW_DOCS_DIR="${OPNGW_DOCS_DIR:-../opngw-docs}"
OUT="${CHECK_OUT_DIR:-.next-check}"

step "dependencies"
pnpm install --frozen-lockfile
step "format"
pnpm exec prettier --check "**/*.{ts,tsx,mjs}"
step "lint"
pnpm lint
step "typecheck"
pnpm typecheck
step "build (static export of $OPNGW_DOCS_DIR into $OUT)"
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
