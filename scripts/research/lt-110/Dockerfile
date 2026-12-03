FROM golang:1.26-bookworm@sha256:ea47ee45f1284d60f9cc09cb2c3bb4f508c256b640bd8bb30342ff13d1adcb52 AS go
FROM oven/bun:1-alpine@sha256:d888c0ae6c86d7866ff10c5aafdd9077b36aee6455b33dd270fb93c0dd5cef6f AS bun
FROM node:24.20.0-alpine@sha256:e67514e5d0f6c46656005e1b693b2ec9d52e80b641307de684d4a015ba7a4eaf
COPY --from=go /usr/local/go /usr/local/go
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
ENV PATH="/usr/local/go/bin:/app/node_modules/.bin:$PATH" \
    NEXT_TELEMETRY_DISABLED=1 NX_DAEMON=false NX_NO_CLOUD=true NX_NATIVE_COMMAND_RUNNER=false \
    GOMAXPROCS=2 NEXT_PRIVATE_BUILD_WORKER=1
WORKDIR /app
COPY package.json bun.lock go.mod go.sum ./
RUN bun install --frozen-lockfile && go mod download
COPY . .
