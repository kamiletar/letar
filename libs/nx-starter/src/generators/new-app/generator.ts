import { generateFiles, type Tree } from '@nx/devkit'
import { fileURLToPath } from 'node:url'
import compatibility from '../../compatibility/compatibility.json' with { type: 'json' }
import { assertProjectIsFree, projectLocation } from '../../utils/tree.js'
import { type AuthMode, installAuth } from '../auth/generator.js'
import { installProjectSkill } from '../skills/generator.js'

export interface NewAppOptions {
  name: string
  scope: string
  directory?: string
  port?: number
  displayName?: string
  description?: string
  auth?: AuthMode | 'none'
}

export type ApplicationContext = { profile: 'minimal' } | {
  profile: 'internal'
  templatesDirectory: string
  overlays?: readonly string[]
  templateValues: () => Record<string, unknown>
}

/** Рендерит переносимый каркас или переданные адаптером внутренние шаблоны. */
export function generateApplication(tree: Tree, options: NewAppOptions, context: ApplicationContext): void {
  const { name, scope, directory = 'apps', port = 3000, displayName = name } = options
  const { directory: appDir, packageName } = projectLocation(name, scope, directory)
  assertProjectIsFree(tree, appDir, name, packageName)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('port должен быть целым числом от 1 до 65535')
  }

  const description = options.description ?? `${displayName} — Next.js приложение`
  const values = { name, scope, appDir, packageName, port, displayName, description }
  if (context.profile === 'internal') {
    const internalValues = { ...context.templateValues(), ...values }
    generateFiles(tree, context.templatesDirectory, appDir, internalValues)
    for (const overlay of context.overlays ?? []) { generateFiles(tree, overlay, appDir, internalValues) }
    return
  }

  generateFiles(tree, fileURLToPath(new URL('./files', import.meta.url)), appDir, {
    ...values,
    titleLiteral: JSON.stringify(displayName),
    descriptionLiteral: JSON.stringify(description),
    signIn: options.auth !== undefined && options.auth !== 'none',
    versions: compatibility.dependencies,
  })
  installProjectSkill(tree, appDir, name)
}

export function newAppGenerator(tree: Tree, options: NewAppOptions): void {
  generateApplication(tree, { ...options, auth: options.auth ?? 'email' }, { profile: 'minimal' })
  if (options.auth !== 'none') {
    const location = projectLocation(options.name, options.scope, options.directory ?? 'apps')
    installAuth(tree, location.directory, options.auth ?? 'email')
  }
}
