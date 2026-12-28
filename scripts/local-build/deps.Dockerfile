FROM oven/bun:1.4.4 AS bun
FROM node:24.24.0-bookworm
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
WORKDIR /work
COPY package.json bun.lock ./
# Bun перемещает общие транзитивные пакеты в корень сокращённого дерева.
RUN --network=none cp bun.lock /tmp/input.lock && bun install --ignore-scripts --lockfile-only && bun -e 'const read=p=>Object.values(Bun.JSONC.parse(require("fs").readFileSync(p,"utf8")).packages);const key=a=>a[0]+" "+a.at(-1);const allowed=new Set(read("/tmp/input.lock").map(key));for(const p of read("bun.lock"))if(!allowed.has(key(p)))throw Error(p[0])'
RUN --mount=type=cache,id=letar-local-bun,target=/root/.bun/install/cache bun install --ignore-scripts --frozen-lockfile --registry https://registry.npmjs.org --network-concurrency 8
ENV NX_DAEMON=false NX_NO_CLOUD=true NX_ISOLATE_PLUGINS=false NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=3584 PATH="/work/node_modules/.bin:${PATH}"
