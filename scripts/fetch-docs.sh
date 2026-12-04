#!/usr/bin/env bash
# Clones the content repository at a ref for CI and container builds (preferred over a submodule:
# the site builds whatever ref the docs repository asks for in its repository_dispatch).
#
#   OPNGW_DOCS_REF   branch, tag or commit SHA (default: main)
#   OPNGW_DOCS_REPO  clone URL (default: https://github.com/benouarets-dev/opngw-docs.git)
#   OPNGW_DOCS_DIR   target directory (default: .docs)
#
# Prints the directory; build with `OPNGW_DOCS_DIR=<dir> pnpm build`.
set -euo pipefail

REF="${OPNGW_DOCS_REF:-main}"
REPO="${OPNGW_DOCS_REPO:-https://github.com/benouarets-dev/opngw-docs.git}"
DIR="${OPNGW_DOCS_DIR:-.docs}"

rm -rf "$DIR"
mkdir -p "$DIR"
git -C "$DIR" init -q
git -C "$DIR" remote add origin "$REPO"
# A shallow fetch works for branches, tags and (on GitHub) full commit SHAs.
git -C "$DIR" fetch -q --depth 1 origin "$REF"
git -C "$DIR" -c advice.detachedHead=false checkout -q FETCH_HEAD
echo "opngw-docs $(git -C "$DIR" rev-parse --short HEAD) ($REF) in $DIR" >&2
echo "$DIR"
