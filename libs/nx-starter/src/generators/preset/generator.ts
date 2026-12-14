import { generateFiles, readJson, type Tree, updateJson, writeJson } from '@nx/devkit'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import compatibility from '../../compatibility/compatibility.json' with { type: 'json' }
import { agentsPath, manifestPath, packageName as plugin, sha256, targetCompatibility } from '../../upgrade/manifest.js'
import { assertProjectIsFree, projectLocation } from '../../utils/tree.js'
import { type AuthMode, installAuth } from '../auth/generator.js'
import { generateApplication } from '../new-app/generator.js'
import { generateLibrary } from '../new-lib/generator.js'
import { installWorkspaceSkills } from '../skills/generator.js'
import { installWorkspaceWorkflow } from './workspace-workflow.js'

interface PresetOptions {
  workspaceName: string
  scope?: string
  example?: 'games'
  auth?: AuthMode | 'none'
}

const gamesApp = 'game-library'
const domain = 'game-library-domain'
const templateVersion = '0.1.10'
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

export async function presetGenerator(
  tree: Tree,
  { workspaceName, scope = workspaceName, example, auth }: PresetOptions,
) {
  projectLocation(workspaceName, scope, 'apps')
  if (tree.exists('.letar/starter.json')) { throw new Error('В этом workspace уже установлен пресет Letar') }
  const games = example === 'games'
  if (games && auth && auth !== 'none') { throw new Error('У примера games своя конфигурация входа.') }
  const app = games ? gamesApp : 'web'
  const { directory: appDir } = projectLocation(app, scope, 'apps')
  if (games) {
    const location = projectLocation(domain, scope, 'libs')
    assertProjectIsFree(tree, location.directory, domain, location.packageName)
  }

  const bootstrap = readJson<{ devDependencies?: Record<string, string> }>(tree, 'package.json')
  const pluginSpec = bootstrap.devDependencies?.[plugin] ?? compatibility.pluginVersion
  const versions = compatibility.dependencies
  const domainPackage = `@${scope}/${domain}`
  const templates = new URL('./files/', import.meta.url)
  const values = { workspaceName, scope, appDir, domainPackage, games, hasAuth: !games && auth !== 'none' }

  generateApplication(tree, {
    name: app,
    scope,
    displayName: games ? 'Библиотека игр' : workspaceName,
    description: games ? 'Каталог игр с фильтрами в URL.' : undefined,
    auth: games ? 'none' : auth ?? 'email',
  }, { profile: 'minimal' })
  if (!games && auth !== 'none') { installAuth(tree, appDir, auth ?? 'email') }

  if (tree.read('packages/.gitkeep')?.length === 0) { tree.delete('packages/.gitkeep') }
  generateFiles(tree, fileURLToPath(new URL('root', templates)), '', values)
  installWorkspaceSkills(tree)
  const projectPaths = [appDir]
  if (games) {
    const libDir = `libs/${domain}`
    await generateLibrary(tree, { name: domain, scope, description: 'URL-фильтры каталога игр.' }, {
      profile: 'public',
    })
    for (const file of ['src/lib/feature.ts', 'src/lib/feature.spec.ts']) { tree.delete(`${libDir}/${file}`) }
    for (const [folder, path] of [['games-root', ''], ['app', appDir], ['domain', libDir]] as const) {
      generateFiles(tree, fileURLToPath(new URL(folder, templates)), path, values)
    }
    configureGames(tree, appDir, libDir, domainPackage)
    projectPaths.push(libDir)
  }
  for (const path of projectPaths) {
    updateJson(tree, `${path}/tsconfig.json`, (json) => ({ ...json, extends: '../../tsconfig.base.json' }))
    tree.write(`${path}/eslint.config.mjs`, "export { default } from '../../eslint.config.mjs'\n")
  }

  writeJson(tree, 'package.json', {
    name: workspaceName,
    version: '0.0.0',
    private: true,
    type: 'module',
    engines: { node: '>=24.22.1 <25', bun: compatibility.runtime.bunCompatible.join(' || ') },
    packageManager: `bun@${compatibility.runtime.bun}`,
    workspaces: ['apps/*', 'libs/*'],
    scripts: {
      nx: 'nx',
      'update-starter': 'letar-update-starter',
      ...(games
        ? {
          setup: 'node scripts/setup.mjs',
          'setup:games': 'node scripts/setup-games.mjs',
          generate: `nx run ${app}:generate`,
          'db:up': 'docker compose --env-file .env.local up --wait',
          'db:down': 'docker compose --env-file .env.local down',
          'db:migrate': `bun run --cwd ${appDir} prisma migrate deploy --config prisma.config.ts`,
          'db:migrate:dev': `bun run --cwd ${appDir} prisma migrate dev --config prisma.config.ts`,
          'db:seed': `bun run --cwd ${appDir} scripts/seed.ts`,
          'db:seed:platforms': `bun run --cwd ${appDir} scripts/seed.ts --platforms-only`,
        }
        : {}),
      dev: `nx run ${app}:dev`,
      build: `nx run ${app}:build`,
      start: `nx run ${app}:start`,
      lint: 'nx run-many -t lint',
      typecheck: 'nx run-many -t typecheck',
      test: 'nx run-many -t test',
      check: 'bun run format:check && nx run-many -t lint,typecheck,test',
      format: 'dprint fmt',
      'format:check': 'dprint check',
    },
    devDependencies: { [plugin]: pluginSpec, ...Object.fromEntries(tooling.map((name) => [name, versions[name]])) },
  })
  installWorkspaceWorkflow(tree)
  tree.write(agentsPath, readFileSync(new URL('../../agents/base.md', import.meta.url)))
  const managedFiles = compatibility.upgrade.managedFiles.map((file) => ({
    ...file,
    sha256: sha256(tree.read(file.path)!),
  }))
  writeJson(tree, manifestPath, {
    schemaVersion: 1,
    starterVersion: compatibility.pluginVersion,
    templateVersion,
    pluginPackage: plugin,
    pluginVersion: compatibility.pluginVersion,
    createdWith: { node: process.versions.node, bun: compatibility.runtime.bun, nx: versions.nx },
    compatibility: targetCompatibility,
    managedFiles,
    userFiles: [
      'apps/**',
      'libs/**',
      'docs/**',
      'tasks/**',
      'CHANGELOG.md',
      '.agents/skills/**',
      '.claude/skills/**',
      '.codex/config.toml',
      '.mcp.json',
      ...(games ? ['scripts/setup.mjs', 'scripts/setup-games.mjs', 'compose.yaml', '.env.example'] : []),
      '.gitignore',
      'AGENTS.md',
      'AGENTS.local.md',
      'CLAUDE.md',
      'README.md',
    ],
    generatedFiles: games ? [`${appDir}/src/generated/**`] : [],
    completedMigrations: [],
  })
}

function configureGames(tree: Tree, appDir: string, libDir: string, domainPackage: string) {
  const versions = compatibility.dependencies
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
}
