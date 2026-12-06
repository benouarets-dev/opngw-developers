# developers.opngw.com or strata.opngw.com as an opngw isolate: Next.js through OpenNext for
# Cloudflare (`opennextjs-cloudflare build`), packed by scripts/opngw-pack.mjs, the pack step of
# opngw's `wrangler` preset: Wrangler's dry-run deploy bundles the OpenNext worker into /worker,
# and the static assets (JavaScript, CSS, fonts, images, public/) go to /opngw. The image is only
# a carrier, FROM scratch: opngw's runner copies both out and runs the worker in workerd, which
# renders the pages on demand and caches them in the KV namespace of opngw.yaml. The content is
# bundled into the worker at build time (scripts/bundle-content.mjs). The build arg SITE picks the
# site (lib/site.ts) and the default content repository.
#
#   docker build -t opngw-developers .                                  # docs from GitHub, main
#   docker build --build-arg DOCS_REF=<sha> -t opngw-developers .
#   docker build --build-context docs=../opngw-docs -t opngw-developers .  # local checkout
#   docker build --build-arg SITE=strata -t opngw-strata-docs .         # opngw-strata, docs/
#   docker build --build-arg SITE=strata \
#     --build-context docs=../opngw-strata/docs -t opngw-strata-docs .  # local checkout
#
# To run the worker locally, build it without Docker (`pnpm build:worker && pnpm preview`, see
# README.md).
#
# The content comes from the `docs` build context when given (the content root, or a repository
# root with the content in DOCS_SUBDIR), otherwise it is cloned by scripts/fetch-docs.sh.

# Empty unless `--build-context docs=<dir>` replaces it with a local content checkout.
FROM alpine:3.22 AS docs

FROM node:22-alpine AS build
RUN apk add --no-cache git && corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
# Build args without the OPNGW_ prefix, which opngw manifests reserve (build.args in opngw.yaml).
# SITE: developers | strata. DOCS_REPO empty: the site's default (opngw-docs for developers,
# opngw-strata for strata). DOCS_SUBDIR unset: the site's default (none for developers, docs for
# strata); set it to "" for a repository whose content is at the root.
ARG SITE=developers
ARG DOCS_REF=main
ARG DOCS_REPO=
ARG DOCS_SUBDIR
RUN --mount=type=bind,from=docs,target=/docs-context \
    export OPNGW_SITE="$SITE" OPNGW_DOCS_REF="$DOCS_REF" OPNGW_DOCS_REPO="$DOCS_REPO"; \
    if [ -n "${DOCS_SUBDIR+set}" ]; then export OPNGW_DOCS_SUBDIR="$DOCS_SUBDIR"; fi; \
    if [ -f /docs-context/toc.yml ]; then cp -r /docs-context /app/.docs; \
    elif [ -n "$DOCS_SUBDIR" ] && [ -f "/docs-context/$DOCS_SUBDIR/toc.yml" ]; then \
      cp -r "/docs-context/$DOCS_SUBDIR" /app/.docs; \
    else scripts/fetch-docs.sh; fi
ENV NEXT_TELEMETRY_DISABLED=1 OPNGW_DOCS_DIR=/app/.docs OPNGW_SITE=$SITE
# `next build` (the package's build script, after scripts/bundle-content.mjs), then the worker.
RUN pnpm build:worker
# What opngw's `wrangler` preset passes for this wrangler.jsonc: the configuration, its main and
# its `assets` block.
RUN WRANGLER_CONFIG=wrangler.jsonc WRANGLER_MAIN=.open-next/worker.js \
    WRANGLER_ASSETS='{"directory":".open-next/assets","binding":"ASSETS"}' \
    node scripts/opngw-pack.mjs

FROM scratch
COPY --from=build /out/worker /worker
COPY --from=build /out/opngw /opngw
