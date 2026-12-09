import { formatFiles, generateFiles, type Tree } from '@nx/devkit'
import { fileURLToPath } from 'node:url'
import { assertProjectIsFree, projectLocation } from '../../utils/tree.js'
import { installProjectSkill } from '../skills/generator.js'

export interface NewLibOptions {
  name: string
  scope: string
  directory?: string
  description?: string
  react?: boolean
}

export type LibraryContext = { profile: 'public' } | {
  profile: 'internal'
  templatesDirectory: string
  reactTemplatesDirectory: string
}

/** Общий Tree-код; внутренний адаптер передаёт шаблоны явно. */
export async function generateLibrary(tree: Tree, options: NewLibOptions, context: LibraryContext): Promise<void> {
  const { name, scope, directory = 'libs', react = false } = options
  const location = projectLocation(name, scope, directory)
  assertProjectIsFree(tree, location.directory, name, location.packageName)
  if (context.profile === 'internal' && (!context.templatesDirectory || !context.reactTemplatesDirectory)) {
    throw new Error('Внутреннему профилю нужны пути к обоим наборам шаблонов')
  }
  const values = {
    name,
    scope,
    react,
    description: options.description ?? `${name} — shared-библиотека`,
    libDir: location.directory,
  }
  const templates = context.profile === 'internal'
    ? context.templatesDirectory
    : fileURLToPath(new URL('./files', import.meta.url))
  generateFiles(tree, templates, location.directory, values)
  if (react) {
    tree.delete(`${location.directory}/src/lib/feature.ts`)
    tree.delete(`${location.directory}/src/lib/feature.spec.ts`)
    const reactTemplates = context.profile === 'internal'
      ? context.reactTemplatesDirectory
      : fileURLToPath(new URL('./files-react', import.meta.url))
    generateFiles(tree, reactTemplates, location.directory, values)
  }
  // Сохраняем прежний формат внутреннего генератора. Публичные шаблоны форматируются dprint.
  if (context.profile === 'internal') { await formatFiles(tree) }
  else { installProjectSkill(tree, location.directory, name) }
}

export async function newLibGenerator(tree: Tree, options: NewLibOptions): Promise<void> {
  await generateLibrary(tree, options, { profile: 'public' })
}
