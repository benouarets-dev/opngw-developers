#!/usr/bin/env bash
# All quality gates of opngw-developers: format, lint, typecheck, the OpenNext build of the worker
# against the content repository, the opngw pack of it, the worker under `wrangler dev` (workerd)
# with smoke checks and a link check that renders every page, and a secret scan.
#
# Site: OPNGW_SITE, developers (default) or strata (lib/site.ts).
# Content: OPNGW_DOCS_DIR, default per site (../opngw-docs, ../opngw-strata/docs).
# The build writes .next and .open-next: do not run it next to `pnpm dev` of the same checkout.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
step() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }

export OPNGW_SITE="${OPNGW_SITE:-developers}"
case "$OPNGW_SITE" in
  developers) DEFAULT_DOCS_DIR="../opngw-docs" ;;
  strata) DEFAULT_DOCS_DIR="../opngw-strata/docs" ;;
  *) echo "check.sh: unknown OPNGW_SITE=$OPNGW_SITE (developers or strata)" >&2; exit 2 ;;
esac
export OPNGW_DOCS_DIR="${OPNGW_DOCS_DIR:-$DEFAULT_DOCS_DIR}"
PORT="${CHECK_PORT:-8787}"
export WRANGLER_SEND_METRICS=false NEXT_TELEMETRY_DISABLED=1

step "dependencies"
pnpm install --frozen-lockfile
step "content ($OPNGW_SITE from $OPNGW_DOCS_DIR)"
node scripts/bundle-content.mjs
step "format"
pnpm exec prettier --check "**/*.{ts,tsx,mjs}"
step "lint"
pnpm lint
step "typecheck"
pnpm typecheck
step "build ($OPNGW_SITE: next build, then the OpenNext worker)"
pnpm build:worker
step "isolate pack"
# What the Dockerfile packs for opngw (scripts/opngw-pack.mjs): the worker bundled by Wrangler's
# dry-run deploy and the static assets with their manifest.
PACK="$(mktemp -d)"
WRANGLER_CONFIG=wrangler.jsonc WRANGLER_MAIN=.open-next/worker.js \
  WRANGLER_ASSETS='{"directory":".open-next/assets","binding":"ASSETS"}' \
  OPNGW_PACK_OUT="$PACK" node scripts/opngw-pack.mjs >/dev/null
for file in worker/index.js opngw/assets.json opngw/assets/_headers opngw/assets/healthz; do
  [ -f "$PACK/$file" ] || { echo "missing in the pack: $file"; exit 1; }
done
node -e '
const a = require(process.argv[1]), site = process.argv[2]
const fail = (m) => { console.error(m); process.exit(1) }
if (!a.worker || a.binding !== "ASSETS") fail("assets.json: no worker or no ASSETS binding")
if (!a.headers.includes("/_next/static/*")) fail("assets.json: _headers missing")
if ((site === "developers") !== a.redirects.includes("/operators")) fail(`assets.json: _redirects wrong for ${site}`)
const html = Object.keys(a.files).filter((f) => f.endsWith(".html"))
if (html.length) fail(`assets.json: rendered pages among the assets: ${html.slice(0, 5).join(", ")}`)
' "$PACK/opngw/assets.json" "$OPNGW_SITE"
printf 'worker %s (%s files), assets %s\n' "$(du -sh "$PACK/worker" | cut -f1)" \
  "$(find "$PACK/worker" -type f | wc -l | tr -d ' ')" "$(du -sh "$PACK/opngw" | cut -f1)"
rm -rf "$PACK"

step "worker in workerd (wrangler dev on :$PORT)"
LOG="$(mktemp)"
pnpm exec wrangler dev --port "$PORT" --ip 127.0.0.1 --show-interactive-dev-session=false \
  >"$LOG" 2>&1 &
WRANGLER=$!
trap 'kill "$WRANGLER" 2>/dev/null || true' EXIT
for _ in $(seq 1 120); do
  curl -fsS "http://127.0.0.1:$PORT/healthz" >/dev/null 2>&1 && break
  kill -0 "$WRANGLER" 2>/dev/null || { cat "$LOG"; echo "wrangler dev exited"; exit 1; }
  sleep 1
done
BASE="http://127.0.0.1:$PORT"
expect() { # expect <path> <status> [grep pattern of headers+body]
  local out code
  out="$(curl -sS -D - "$BASE$1")" || { echo "$1: no answer"; tail -50 "$LOG"; exit 1; }
  code="$(awk 'NR == 1 { print $2 }' <<<"$out")"
  [ "$code" = "$2" ] || { echo "$1: $code, expected $2"; tail -50 "$LOG"; exit 1; }
  if [ -n "${3:-}" ] && ! grep -qiE "$3" <<<"$out"; then
    echo "$1: no match for $3"; exit 1
  fi
  echo "ok $1 $code"
}
expect /healthz 200 '^ok'
expect / 200 'x-content-type-options: nosniff'
expect /does-not-exist 404 'Page not found'
expect /search.json 200 '"documentCount"'
expect /robots.txt 200 'Sitemap:'
if [ "$OPNGW_SITE" = developers ]; then
  expect /operators/x 301 'location: /self-hosting/x'
else
  expect /operators 404
fi
step "links (every page rendered by the worker)"
node scripts/check-links.mjs "$BASE"
kill "$WRANGLER" 2>/dev/null || true
rm -f "$LOG"
if command -v gitleaks >/dev/null 2>&1; then
  step "secrets"
  gitleaks git --no-banner .
else
  printf '\033[1;33mgitleaks not installed: secret scan skipped\033[0m\n'
fi
step "cleanup"
rm -rf .open-next .wrangler

printf '\n\033[1;32mAll gates green.\033[0m\n'
