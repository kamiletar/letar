import { fileURLToPath } from 'node:url'

export const standaloneConfig = {
  output: 'standalone',
  outputFileTracingRoot: fileURLToPath(new URL('../', import.meta.url)),
}
