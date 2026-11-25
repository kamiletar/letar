import { generateFiles, readJson, type Tree, updateJson, writeJson } from '@nx/devkit'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import compatibility from '../../compatibility/compatibility.json' with { type: 'json' }
import { assertProjectIsFree, projectLocation } from '../../utils/tree.js'
import { generateApplication } from '../new-app/generator.js'
import { generateLibrary } from '../new-lib/generator.js'

interface PresetOptions {
  workspaceName: string
  scope?: string
}

const app = 'game-library'
const domain = 'game-library-domain'
const plugin = '@letar/nx'
const templateVersion = '0.1.5'
const tooling = ['nx', 'eslint', 'typescript', 'vitest', 'dprint', '@types/node'] as const
const runtime = [
  '@next/env',
  '@prisma/adapter-pg',
  '@prisma/client',
  '@zenstackhq/orm',
  '@zenstackhq/plugin-policy',
  '@zenstackhq/schema',
  'better-auth',
  'kysely',
  'pg',
  'server-only',
  'zod',
  '@letar/forms',
  '@letar/forms-core',
  '@letar/forms-query',
  '@tanstack/react-query',
] as const
const dataTooling = [
  '@types/pg',
  '@zenstackhq/cli',
  '@zenstackhq/sdk',
  '@zenstackhq/zod',
  '@letar/zenstack-form-plugin',
  'prisma',
] as const

export async function presetGenerator(tree: Tree, { workspaceName, scope = workspaceName }: PresetOptions) {
  projectLocation(workspaceName, scope, 'apps')
  if (tree.exists('.letar/starter.json')) { throw new Error('В этом workspace уже установлен пресет Letar') }
  for (const [name, parent] of [[app, 'apps'], [domain, 'libs']] as const) {
    const location = projectLocation(name, scope, parent)
    assertProjectIsFree(tree, location.directory, name, location.packageName)
  }

  const bootstrap = readJson<{ devDependencies?: Record<string, string> }>(tree, 'package.json')
  const pluginSpec = bootstrap.devDependencies?.[plugin] ?? compatibility.pluginVersion
  const versions = compatibility.dependencies
  const appDir = `apps/${app}`
  const libDir = `libs/${domain}`
  const domainPackage = `@${scope}/${domain}`

  generateApplication(tree, {
    name: app,
    scope,
    displayName: 'Библиотека игр',
    description: 'Каталог игр с фильтрами в URL.',
  }, { profile: 'minimal' })
  await generateLibrary(tree, { name: domain, scope, description: 'URL-фильтры каталога игр.' }, { profile: 'public' })

  for (const file of ['src/lib/feature.ts', 'src/lib/feature.spec.ts']) { tree.delete(`${libDir}/${file}`) }
  if (tree.read('packages/.gitkeep')?.length === 0) { tree.delete('packages/.gitkeep') }
  const templates = new URL('./files/', import.meta.url)
  for (const [folder, path] of [['root', ''], ['app', appDir], ['domain', libDir]] as const) {
    generateFiles(tree, fileURLToPath(new URL(folder, templates)), path, { workspaceName, scope, domainPackage })
  }
  for (const path of [appDir, libDir]) {
    updateJson(tree, `${path}/tsconfig.json`, (json) => ({ ...json, extends: '../../tsconfig.base.json' }))
    tree.write(`${path}/eslint.config.mjs`, "export { default } from '../../eslint.config.mjs'\n")
  }

  updateJson(tree, `${appDir}/package.json`, (json) => ({
    ...json,
    dependencies: {
      ...json.dependencies,
      ...Object.fromEntries(runtime.map((name) => [name, versions[name]])),
      [domainPackage]: 'workspace:*',
    },
    devDependencies: {
      ...json.devDependencies,
      ...Object.fromEntries(dataTooling.map((name) => [name, versions[name]])),
    },
  }))
  updateJson(tree, `${appDir}/project.json`, (json) => {
    const targets = json.targets
    targets.generate = {
      executor: 'nx:run-commands',
      options: {
        cwd: appDir,
        commands: ['zenstack generate', 'prisma generate --config prisma.config.ts'],
        parallel: false,
      },
      cache: true,
      inputs: ['{projectRoot}/schema.zmodel', '{projectRoot}/prisma.config.ts', '{workspaceRoot}/bun.lock'],
      outputs: ['{projectRoot}/src/generated'],
    }
    for (const target of ['dev', 'build', 'typecheck', 'test']) {
      targets[target].dependsOn = target === 'build' ? ['^build', 'generate'] : ['generate']
    }
    return json
  })
  updateJson(tree, `${libDir}/package.json`, (json) => ({ ...json, dependencies: { zod: versions.zod } }))

  writeJson(tree, 'package.json', {
    name: workspaceName,
    version: '0.0.0',
    private: true,
    type: 'module',
    engines: { node: '>=24.22.1 <25', bun: compatibility.runtime.bun },
    packageManager: `bun@${compatibility.runtime.bun}`,
    workspaces: ['apps/*', 'libs/*'],
    scripts: {
      nx: 'nx',
      setup: 'node scripts/setup.mjs',
      generate: `nx run ${app}:generate`,
      'db:up': 'docker compose --env-file .env.local up --wait',
      'db:down': 'docker compose --env-file .env.local down',
      'db:migrate': `bun run --cwd ${appDir} prisma migrate deploy --config prisma.config.ts`,
      'db:migrate:dev': `bun run --cwd ${appDir} prisma migrate dev --config prisma.config.ts`,
      'db:seed': `bun run --cwd ${appDir} scripts/seed.ts`,
      'db:seed:platforms': `bun run --cwd ${appDir} scripts/seed.ts --platforms-only`,
      dev: `nx run ${app}:dev`,
      build: `nx run ${app}:build`,
      start: `nx run ${app}:start`,
      lint: 'nx run-many -t lint',
      typecheck: 'nx run-many -t typecheck',
      test: 'nx run-many -t test',
      format: 'dprint fmt',
      'format:check': 'dprint check',
    },
    devDependencies: { [plugin]: pluginSpec, ...Object.fromEntries(tooling.map((name) => [name, versions[name]])) },
  })
  const agents = '.letar/AGENTS.base.md'
  tree.write(agents, readFileSync(new URL('../../agents/base.md', import.meta.url)))
  const managedFiles = ['package.json', 'nx.json', 'tsconfig.base.json', 'eslint.config.mjs', 'dprint.json', agents]
    .map((path) => ({
      path,
      strategy: path === agents ? 'replace-if-unmodified' : 'merge',
      sha256: createHash('sha256').update(tree.read(path)!).digest('hex'),
    }))
  writeJson(tree, '.letar/starter.json', {
    schemaVersion: 1,
    starterVersion: compatibility.pluginVersion,
    templateVersion,
    pluginPackage: plugin,
    pluginVersion: compatibility.pluginVersion,
    createdWith: { node: process.versions.node, bun: compatibility.runtime.bun, nx: versions.nx },
    compatibility: { [plugin]: compatibility.pluginVersion, ...versions },
    managedFiles,
    userFiles: [
      'apps/**',
      'libs/**',
      'scripts/setup.mjs',
      'compose.yaml',
      '.env.example',
      '.gitignore',
      'AGENTS.md',
      'AGENTS.local.md',
      'README.md',
      'docs/**',
    ],
    generatedFiles: ['apps/game-library/src/generated/**'],
    completedMigrations: [],
  })
}
