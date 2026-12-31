FROM oven/bun:1.5.0
WORKDIR /srv
RUN bun add --exact --ignore-scripts zod@4.6.7
COPY scripts/task-allocator.mjs ./scripts/
COPY infra/task-allocator/ops.mjs ./infra/task-allocator/
USER 1000:1000
CMD ["bun", "--no-env-file", "scripts/task-allocator.mjs", "serve", "/data/registry.sqlite"]
