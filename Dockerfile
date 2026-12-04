# developers.opngw.com as a container: build the static export, serve out/ with nginx.
#
#   docker build -t opngw-developers .                                  # docs from GitHub, main
#   docker build --build-arg OPNGW_DOCS_REF=<sha> -t opngw-developers .
#   docker build --build-context docs=../opngw-docs -t opngw-developers .  # local checkout
#
# The content comes from the `docs` build context when given, otherwise it is cloned.

# Empty unless `--build-context docs=<dir>` replaces it with a local content checkout.
FROM alpine:3.22 AS docs

FROM node:22-alpine AS build
RUN apk add --no-cache git && corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ARG OPNGW_DOCS_REF=main
ARG OPNGW_DOCS_REPO=https://github.com/benouarets-dev/opngw-docs.git
RUN --mount=type=bind,from=docs,target=/docs-context \
    if [ -f /docs-context/toc.yml ]; then cp -r /docs-context /app/.docs; \
    else OPNGW_DOCS_REF="$OPNGW_DOCS_REF" OPNGW_DOCS_REPO="$OPNGW_DOCS_REPO" scripts/fetch-docs.sh; fi
ENV NEXT_TELEMETRY_DISABLED=1 OPNGW_DOCS_DIR=/app/.docs
RUN pnpm build

FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/out /usr/share/nginx/html
EXPOSE 8080
