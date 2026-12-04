#!/usr/bin/env bash
# Clones the content repository at a ref for CI and container builds (preferred over a submodule:
# the site builds whatever ref the docs repository asks for in its repository_dispatch).
#
#   OPNGW_SITE         developers (default) or strata; picks the defaults below
#   OPNGW_DOCS_REF     branch, tag or commit SHA (default: main)
#   OPNGW_DOCS_REPO    clone URL (developers: https://github.com/benouarets-dev/opngw-docs.git,
#                      strata: https://github.com/benouarets-dev/opngw-strata.git)
#   OPNGW_DOCS_SUBDIR  folder of the content inside the repository (developers: none, strata: docs)
#   OPNGW_DOCS_DIR     target directory (default: .docs)
#
# The target directory holds the content root (the subfolder's files when OPNGW_DOCS_SUBDIR is
# set) plus the clone's .git, so `git -C <dir> rev-parse HEAD` names the built commit.
# Prints the directory; build with `OPNGW_SITE=<site> OPNGW_DOCS_DIR=<dir> pnpm build`.
set -euo pipefail

SITE="${OPNGW_SITE:-developers}"
case "$SITE" in
  developers)
    DEFAULT_REPO="https://github.com/benouarets-dev/opngw-docs.git"
    DEFAULT_SUBDIR=""
    ;;
  strata)
    DEFAULT_REPO="https://github.com/benouarets-dev/opngw-strata.git"
    DEFAULT_SUBDIR="docs"
    ;;
  *)
    echo "fetch-docs: unknown OPNGW_SITE=$SITE (developers or strata)" >&2
    exit 2
    ;;
esac

REF="${OPNGW_DOCS_REF:-main}"
REPO="${OPNGW_DOCS_REPO:-$DEFAULT_REPO}"
SUBDIR="${OPNGW_DOCS_SUBDIR-$DEFAULT_SUBDIR}"
SUBDIR="${SUBDIR#/}"
SUBDIR="${SUBDIR%/}"
DIR="${OPNGW_DOCS_DIR:-.docs}"

rm -rf "$DIR"
if [ -z "$SUBDIR" ]; then
  CLONE="$DIR"
else
  CLONE="$(mktemp -d "${TMPDIR:-/tmp}/opngw-docs.XXXXXX")"
  trap 'rm -rf "$CLONE"' EXIT
fi
mkdir -p "$CLONE"
git -C "$CLONE" init -q
git -C "$CLONE" remote add origin "$REPO"
# A shallow fetch works for branches, tags and (on GitHub) full commit SHAs.
git -C "$CLONE" fetch -q --depth 1 origin "$REF"
git -C "$CLONE" -c advice.detachedHead=false checkout -q FETCH_HEAD
if [ -n "$SUBDIR" ]; then
  if [ ! -d "$CLONE/$SUBDIR" ]; then
    echo "fetch-docs: $REPO@$REF has no folder $SUBDIR" >&2
    exit 1
  fi
  mkdir -p "$(dirname "$DIR")"
  mv "$CLONE/$SUBDIR" "$DIR"
  mv "$CLONE/.git" "$DIR/.git"
fi
echo "$SITE content $(git -C "$DIR" rev-parse --short HEAD) ($REPO@$REF${SUBDIR:+, $SUBDIR/}) in $DIR" >&2
echo "$DIR"
