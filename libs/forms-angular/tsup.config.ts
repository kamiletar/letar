import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    index: 'out-tsc/npm/index.js',
  },
  format: ['esm'],
  dts: { entry: { index: 'out-tsc/npm/index.d.ts' } },
  tsconfig: 'tsconfig.publish.json',
  splitting: true,
  treeshake: true,
  clean: true,
  outDir: 'dist',
  // Внутренние @letar/* не вбандливаем: forms-core — опубликованный peer, остальное — devDependencies-только-типы
  external: [/^@letar\//],
  target: 'es2022',
  sourcemap: true,
  esbuildOptions(options) {
    // Angular linker определяет partial-декларации по именам в исходном коде.
    options.charset = 'utf8'
  },
})
