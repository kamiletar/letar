import { generateLibrary } from '@letar/nx'
import { logger, type Tree } from '@nx/devkit'
import { templatesDirFor } from '../../utils/tree'
import type { NewLibGeneratorSchema } from './schema'

const templatesDir = templatesDirFor(import.meta.url)

export async function newLibGenerator(tree: Tree, options: NewLibGeneratorSchema): Promise<void> {
  const { name } = options
  await generateLibrary(tree, {
    name,
    react: options.react,
    scope: 'letar',
    directory: 'libs',
    description: options.description ?? `${name} — shared-библиотека монорепо letar`,
  }, {
    profile: 'internal',
    templatesDirectory: templatesDir,
    reactTemplatesDirectory: templatesDirFor(import.meta.url, 'files-react'),
  })

  logger.info(`✅ libs/${name} создан (@letar/${name}).`)
  logger.info(
    `Подключение к приложению (обязательно, см. .claude/rules/libs.md#подключение-к-приложению): `
      + `'@letar/${name}': 'workspace:*' в реальные dependencies приложения + bun install.`,
  )
  logger.info(
    `'paths' в tsconfig.json и 'implicitDependencies' — вспомогательные, не обязательные (nx sync здесь не поможет — отключён в nx.json).`,
  )
  logger.info(`nx typecheck:tsgo ${name} && nx lint ${name} && nx test ${name} — проверить сгенерированный каркас.`)
}
