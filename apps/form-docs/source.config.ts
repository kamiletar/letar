import { rehypeCodeDefaultOptions } from 'fumadocs-core/mdx-plugins'
import { defineConfig, defineDocs } from 'fumadocs-mdx/config'

export const docs = defineDocs({
  dir: 'content/docs',
})

export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: {
      ...rehypeCodeDefaultOptions,
      // Fumadocs проверяет псевдоним до ленивой загрузки грамматики.
      langs: ['prisma'],
      langAlias: { zmodel: 'prisma' },
    },
  },
})
