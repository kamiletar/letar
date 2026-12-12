import { copyFileSync } from 'node:fs'
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    client: 'src/client/index.ts',
    next: 'src/client/next.ts',
    server: 'src/server/index.ts',
  },
  format: ['esm'],
  tsconfig: 'tsconfig.publish.json',
  outDir: 'dist',
  target: 'es2022',
  sourcemap: true,
  splitting: false,
  clean: true,
  dts: true,
  async onSuccess() {
    for (const file of ['README.md', 'CHANGELOG.md', 'LICENSE']) {
      copyFileSync(file, `dist/${file}`)
    }
  },
})
