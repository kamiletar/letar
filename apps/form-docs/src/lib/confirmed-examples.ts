import type { AdapterKey } from './adapter-install'

const attributes: Partial<Record<string, AdapterKey>> = {
  chakra: 'react-chakra',
  shadcn: 'react-shadcn',
  vue: 'vue-shadcn',
  angular: 'angular',
}

// Учитываем только явно подключённые файлы в компоненте примера этой статьи.
export function confirmedExamples(mdx: string, hasSource: (path: string) => boolean): AdapterKey[] {
  const keys = new Set<AdapterKey>()
  for (const [tag] of mdx.replace(/^```[^]*?^```/gm, '').matchAll(/<SkinCodeFile\b[^>]*\/>/g)) {
    for (const [, attr, path] of tag.matchAll(/\s(angular|chakra|shadcn|vue)="([^"]+)"/g)) {
      const key = attributes[attr]
      if (key && hasSource(path)) { keys.add(key) }
    }
  }
  return [...keys]
}
