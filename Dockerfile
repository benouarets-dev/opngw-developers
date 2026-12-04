# developers.opngw.com or strata.opngw.com as a container: build the static export, serve out/
# with nginx. The build arg SITE picks the site (lib/site.ts) and the default content repository.
#
#   docker build -t opngw-developers .                                  # docs from GitHub, main
#   docker build --build-arg DOCS_REF=<sha> -t opngw-developers .
#   docker build --build-context docs=../opngw-docs -t opngw-developers .  # local checkout
#   docker build --build-arg SITE=strata -t opngw-strata-docs .         # opngw-strata, docs/
#   docker build --build-arg SITE=strata \
#     --build-context docs=../opngw-strata/docs -t opngw-strata-docs .  # local checkout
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
RUN pnpm build

FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out /usr/share/nginx/html
EXPOSE 8080
