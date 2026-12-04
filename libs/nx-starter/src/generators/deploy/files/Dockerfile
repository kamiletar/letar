# syntax=docker/dockerfile:1
FROM oven/bun:<BUN_VERSION> AS bun
FROM node:<NODE_VERSION>-bookworm-slim AS build
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /workspace
ENV NX_DAEMON=false NX_NO_CLOUD=true
COPY . .
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --frozen-lockfile
RUN bun run nx run <APP_PROJECT>:build
RUN set -eu; \
    app="<APP_DIRECTORY>"; \
    test -f "$app/.next/standalone/$app/server.js" || { echo "Не найден standalone server.js. Проверь Next config."; exit 1; }; \
    mkdir -p /opt/standalone; \
    cp -a "$app/.next/standalone/." /opt/standalone/; \
    cp -a "$app/.next/static" "/opt/standalone/$app/.next/static"; \
    if [ -d "$app/public" ]; then cp -a "$app/public" "/opt/standalone/$app/public"; fi
RUN set -eu; \
    mkdir -p /opt/standalone/deploy; \
    if [ -f deploy/migrate.mjs ]; then \
        cp deploy/migrate.mjs /opt/standalone/deploy/migrate.mjs; \
    elif [ -f deploy/prisma-migrate.mjs ]; then \
        app="<APP_DIRECTORY>"; target="/opt/standalone/deploy/workspace/$app"; \
        mkdir -p "$target/src/generated"; \
        cp deploy/prisma-migrate.mjs /opt/standalone/deploy/migrate.mjs; \
        cp -a node_modules /opt/standalone/deploy/workspace/; \
        if [ -d "$app/node_modules" ]; then cp -a "$app/node_modules" "$target/"; fi; \
        cp -a "$app/prisma.config.ts" "$app/prisma" "$target/"; \
        cp "$app/src/generated/schema.prisma" "$target/src/generated/"; \
    fi

FROM node:<NODE_VERSION>-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /opt/standalone/ ./
USER node
EXPOSE 3000
CMD ["node", "<APP_DIRECTORY>/server.js"]
