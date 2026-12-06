#!/usr/bin/env bash
# strata.opngw.com in development, next to `pnpm dev` (developers.opngw.com on :3011): its own
# port and its own dist directory, so the two dev servers never share a .next.
#
#   PORT              default 3012
#   OPNGW_DOCS_DIR    default ../opngw-strata/docs (the docs/ folder of the Strata checkout)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

export OPNGW_SITE=strata
export NEXT_DIST_DIR="${NEXT_DIST_DIR:-.next-strata}"
node scripts/bundle-content.mjs --dev
exec pnpm exec next dev --port "${PORT:-3012}" "$@"
