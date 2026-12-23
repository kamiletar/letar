import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const baseline = '0.0.0-fixture'
const plugin = '@letar/nx'
const steps = ['record-workspace-package-input', 'refresh-managed-agents-for-profiles']
const agentsPath = '.letar/AGENTS.base.md'
const manifestPath = '.letar/starter.json'
const packageInput = '{workspaceRoot}/package.json'
const hash = (data) => createHash('sha256').update(data).digest('hex')

async function withRegistry(artifact, manifest, action) {
  const contents = readFileSync(artifact)
  const registry = createServer((request, response) => {
    const path = decodeURIComponent(request.url)
    if (path === '/@letar/nx/-/letar-nx.tgz') {
      response.setHeader('content-type', 'application/octet-stream')
      response.end(contents)
      return
    }
    if (path === '/@letar/nx' || path === '/@letar/nx/' + manifest.version) {
      const tarball = `http://127.0.0.1:${registry.address().port}/@letar/nx/-/letar-nx.tgz`
      const version = { ...manifest, dist: { tarball, shasum: createHash('sha1').update(contents).digest('hex') } }
      const body = path.endsWith('/' + manifest.version)
        ? version
        : { name: plugin, 'dist-tags': { latest: manifest.version }, versions: { [manifest.version]: version } }
      response.setHeader('content-type', 'application/json')
      response.end(JSON.stringify(body))
      return
    }
    response.writeHead(307, { location: new URL('https://registry.npmjs.org' + request.url).href }).end()
  })
  registry.listen(0, '127.0.0.1')
  await once(registry, 'listening')
  try {
    await action(`http://127.0.0.1:${registry.address().port}`)
  } finally {
    await new Promise((done) => registry.close(done))
  }
}

export async function checkUpgrade({ workspace, archive, artifacts, dist, env, database }) {
  const read = (path) => readFileSync(join(workspace, path), 'utf8')
  const write = (path, data) => writeFileSync(join(workspace, path), data)
  const json = (path) => JSON.parse(read(path))
  const save = (path, value) => write(path, JSON.stringify(value, null, 2) + '\n')
  const previousAssets = join(import.meta.dirname, 'fixtures/upgrade')
  const previousAgents = readFileSync(join(previousAssets, 'agents.base.md'))
  const previousNx = readFileSync(join(previousAssets, 'nx.json'))
  const upgradeSkills = ['.agents', '.claude'].map((root) => root + '/skills/update-starter/SKILL.md')
  const targetManifest = json(manifestPath)
  const targetPkg = JSON.parse(readFileSync(join(dist, 'package.json')))
  const targetVersion = targetPkg.version
  const targetAgents = read(agentsPath)
  const previousManifest = () => ({
    ...targetManifest,
    starterVersion: baseline,
    pluginVersion: baseline,
    templateVersion: '0.1.5',
    compatibility: { ...targetManifest.compatibility, [plugin]: baseline },
    managedFiles: targetManifest.managedFiles.map((entry) => ({ ...entry, sha256: hash(read(entry.path)) })),
    completedMigrations: [],
  })
  const bun = (args, options = {}) => execFileSync('bun', args, { cwd: workspace, env, stdio: 'inherit', ...options })
  const nx = (...args) => bun(['run', 'nx', ...args])
  const nxOutput = (...args) => bun(['run', 'nx', ...args], { stdio: 'pipe', encoding: 'utf8' })
  const nxReject = (args, error) =>
    assert.throws(
      () => nxOutput(...args),
      (failure) => {
        assert.notEqual(failure.status, 0)
        assert.match(String(failure.stdout) + String(failure.stderr), error)
        return true
      },
    )
  const runMigrations = ['migrate', '--run-migrations', '--agentic=false', '--create-commits=false', '--skip-install']
  const plan = ['g', '@letar/nx:upgrade-plan', '--no-interactive']
  const finalize = ['g', '@letar/nx:upgrade-finalize', '--no-interactive']

  // Упакованный неопубликованный fixture использует конфиги той же проверенной связки
  // и исторические managed-файлы. Nx сам читает metadata и строит план из целевого tarball.
  const oldDist = join(artifacts, 'fixture-dist')
  cpSync(dist, oldDist, { recursive: true })
  writeFileSync(join(oldDist, 'package.json'), JSON.stringify({ ...targetPkg, version: baseline, private: true }))
  writeFileSync(join(oldDist, 'migrations.json'), '{"generators": {}, "packageJsonUpdates": {}}\n')
  writeFileSync(join(oldDist, 'agents/base.md'), previousAgents)
  const oldGenerators = JSON.parse(readFileSync(join(oldDist, 'generators.json')))
  delete oldGenerators.generators['upgrade-plan']
  delete oldGenerators.generators['upgrade-finalize']
  writeFileSync(join(oldDist, 'generators.json'), JSON.stringify(oldGenerators))
  const localArchives = join(workspace, '.letar/packages')
  mkdirSync(localArchives, { recursive: true })
  bun(['pm', 'pack', '--destination', localArchives], { cwd: oldDist })
  const rootPackage = json('package.json')
  rootPackage.devDependencies[plugin] = `file:.letar/packages/letar-nx-${baseline}.tgz`
  rootPackage.config = { customTool: 'keep this setting' }
  rootPackage.packageManager = 'bun@1.4.4'
  rootPackage.engines.bun = '1.4.4 || 1.4.5'
  save('package.json', rootPackage)
  const appPackagePath = 'apps/game-library/package.json'
  const appPackage = json(appPackagePath)
  save(appPackagePath, {
    ...appPackage,
    dependencies: { ...appPackage.dependencies, '@letar/forms': '3.1.1', '@letar/forms-core': '0.31.0' },
  })
  write('nx.json', previousNx)
  write(agentsPath, previousAgents)
  save(manifestPath, previousManifest())
  const handoffSkills = ['.agents/skills/task-handoff/SKILL.md', '.claude/skills/task-handoff/SKILL.md']
  const developmentSkills = [
    'nextjs-expert',
    'nx-monorepo',
    'chakra-theming',
    'test-coverage-analyzer',
    'art-direction',
    'auth-policy-validator',
    'e2e-test-writer',
    'ecommerce-patterns',
    'i18n-multilingual',
    'image-optimization',
    'landing-page-design',
    'marketing-copy',
    'mobile-ui',
    'offer-strategy',
    'pwa-offline',
    'search-indexing-check',
    'security-auditor',
    'tanstack-query',
    'ui-ux-audit',
  ].flatMap((name) => ['.agents', '.claude'].map((client) => `${client}/skills/${name}/SKILL.md`))
  const customSkill = developmentSkills[0]
  const customInstructions = '# Инструкции команды для Next.js\n'
  for (const skill of [...upgradeSkills, ...handoffSkills, ...developmentSkills.slice(1)]) {
    rmSync(join(workspace, skill))
  }
  write(customSkill, customInstructions)
  bun(['install'])
  assert.equal(json('node_modules/@letar/nx/package.json').version, baseline)
  database?.('prepare')

  await withRegistry(archive, targetPkg, async (registry) => {
    // Fixture проверяет миграции на Nx из lockfile. Временный реестр раздаёт архив только @letar/nx.
    const registryEnv = { ...env, npm_config_registry: registry + '/', NX_MIGRATE_USE_LOCAL: 'true' }
    const run = async (args) => {
      const child = spawn('bun', args, { cwd: workspace, env: registryEnv, stdio: 'inherit' })
      const [code] = await once(child, 'exit')
      assert.equal(code, 0, args.join(' '))
    }
    await run(['run', 'nx', 'migrate', `${plugin}@${targetVersion}`, '--no-interactive'])
    assert.deepEqual(json('package.json'), {
      ...rootPackage,
      devDependencies: { ...rootPackage.devDependencies, [plugin]: targetVersion },
    })
    assert.deepEqual(
      json('migrations.json').migrations.filter(({ package: name }) => name === plugin).map(({ name }) => name),
      [
        ...steps,
        'install-workspace-skills',
        'install-idea-to-roadmap-skill',
        'refresh-agent-task-workflow',
        'refresh-project-skill-workflow',
        'route-managed-workspace-skills',
        'install-update-starter-skill',
        'refresh-testing-workflow',
        'install-transcribe-call',
        'install-task-handoff',
        'use-latest-starter-channel',
        'refresh-update-reminder',
        'prepare-workspace-for-starter-doctor',
        'prepare-workspace-for-end-session',
        'refresh-project-skill-guidance',
        'update-forms-pin',
        'install-development-skills',
        'update-bun-runtime',
        'install-default-development-skills',
      ],
    )
    await run(['install', '--registry', registry + '/'])
    assert.equal(json('node_modules/@letar/nx/package.json').version, targetVersion)
    await run(['install', '--frozen-lockfile', '--registry', registry + '/'])
    assert.match(nxOutput(...plan), /0\.0\.0-fixture →/)
    assert.match(nxOutput(...plan), /upgrade-finalize/)
    nxReject([...finalize, '--checks-passed'], /Выполни миграции Nx/)
    nx(...runMigrations)
    assert.deepEqual(json(appPackagePath), appPackage)
    assert.deepEqual(json('package.json'), {
      ...rootPackage,
      packageManager: 'bun@1.5.0',
      engines: { ...rootPackage.engines, bun: '1.4.4 || 1.4.5 || 1.5.0' },
      devDependencies: { ...rootPackage.devDependencies, [plugin]: targetVersion },
    })
    await run(['install', '--registry', registry + '/'])
    await run(['install', '--frozen-lockfile', '--registry', registry + '/'])
    const requireApp = createRequire(join(workspace, appPackagePath))
    assert.equal(requireApp('@letar/forms/package.json').version, '3.2.1')
    assert.equal(requireApp('@letar/forms-core/package.json').version, '0.33.0')
  })

  assert.equal(read(agentsPath), targetAgents)
  assert.match(read(upgradeSkills[0]), /files-workspace\/update-starter\/SKILL\.md/)
  assert.equal(read(upgradeSkills[0]), read(upgradeSkills[1]))
  assert.match(read(handoffSkills[0]), /files-workspace\/task-handoff\/SKILL\.md/)
  assert.equal(read(handoffSkills[0]), read(handoffSkills[1]))
  assert.equal(read(customSkill), customInstructions)
  assert.equal(read(developmentSkills[1]), customInstructions)
  for (const skill of developmentSkills.slice(2)) {
    const name = skill.split('/')[2]
    assert.ok(read(skill).includes(`name: ${name}\n`))
  }
  assert.deepEqual(json(manifestPath).completedMigrations, steps)
  assert.equal(json(manifestPath).starterVersion, baseline)
  assert.ok(json('nx.json').namedInputs.shared.includes(packageInput))
  console.log('Переход с неизменённого baseline пройден.')

  // Второй прогон с тем же планом Nx: локальный код, изменённый wrapper и конфликт снимка.
  write('nx.json', previousNx)
  write(agentsPath, previousAgents)
  const clientFiles = [
    'apps/game-library/src/features/games/game-data.ts',
    'libs/game-library-domain/src/filters.spec.ts',
    'apps/game-library/schema.zmodel',
    'apps/game-library/prisma/migrations/20261123000000_initial/migration.sql',
    'AGENTS.md',
    'AGENTS.local.md',
    ...handoffSkills,
    'README.md',
    'docs/learning-path.md',
  ]
  for (const path of clientFiles) {
    if (path.endsWith('.sql')) { continue }
    const comment = /\.(ts|zmodel)$/.test(path) ? '// Правка владельца fixture.' : '<!-- Правка владельца fixture. -->'
    const original = path === 'AGENTS.local.md' ? '# Локальные инструкции\n' : read(path)
    write(path, original.trimEnd() + '\n\n' + comment + '\n')
  }
  const originals = new Map(clientFiles.map((path) => [path, read(path)]))
  const original = previousManifest()
  const originalConfig = json('nx.json')
  const extendedConfig = {
    ...originalConfig,
    namedInputs: {
      ...originalConfig.namedInputs,
      shared: [...originalConfig.namedInputs.shared, '{workspaceRoot}/README.md'],
    },
    targetDefaults: { ...originalConfig.targetDefaults, format: { cache: false } },
  }
  const tracked = ['nx.json', agentsPath, manifestPath]
  const snapshot = () => tracked.map(read)
  for (const unsupported of ['неизвестная', '0.0.0', '99.0.0']) {
    save(manifestPath, { ...original, starterVersion: unsupported, pluginVersion: unsupported })
    const before = snapshot()
    nxReject(runMigrations, /не поддерживается/)
    assert.deepEqual(snapshot(), before)
  }
  save(manifestPath, original)
  save('nx.json', { ...extendedConfig, namedInputs: { ...extendedConfig.namedInputs, shared: ['other'] } })
  const invalid = snapshot()
  nxReject(runMigrations, /Конфликт nx.json: namedInputs.shared/)
  assert.deepEqual(snapshot(), invalid)
  save('nx.json', extendedConfig)
  const conflicted = previousAgents.toString() + '\nЛокальная правка снимка.\n'
  write(agentsPath, conflicted)
  nxReject(runMigrations, /git diff --no-index/)
  assert.equal(read(agentsPath), conflicted)
  assert.deepEqual(json(manifestPath).completedMigrations, [steps[0]])
  assert.equal(json(manifestPath).starterVersion, baseline)
  assert.match(nxOutput(...plan), /Готово: record-workspace-package-input/)
  assert.match(nxOutput(...plan), /Ожидает: refresh-managed-agents/)
  assert.deepEqual(json('nx.json'), {
    ...extendedConfig,
    namedInputs: { ...extendedConfig.namedInputs, shared: [...extendedConfig.namedInputs.shared, packageInput] },
  })
  // Имитируем прерванный flush после записи снимка, до записи второго шага в manifest.
  write(agentsPath, targetAgents)
  nx(...runMigrations)
  const applied = snapshot()
  nx(...runMigrations)
  assert.deepEqual(snapshot(), applied)
  nxReject(finalize, /--checks-passed/)
  for (const task of ['generate', 'lint', 'typecheck', 'test', 'build']) { bun(['run', task]) }
  nx(...finalize, '--checks-passed')
  const finalized = json(manifestPath)
  assert.equal(finalized.starterVersion, targetVersion)
  assert.equal(finalized.pluginVersion, targetVersion)
  assert.equal(finalized.templateVersion, original.templateVersion)
  assert.deepEqual(finalized.completedMigrations, steps)
  assert.deepEqual(finalized.compatibility, targetManifest.compatibility)
  for (const path of tracked.slice(0, 2)) {
    assert.equal(finalized.managedFiles.find((entry) => entry.path === path).sha256, hash(read(path)))
  }
  const finished = snapshot()
  nx(...runMigrations)
  nx(...finalize, '--checks-passed')
  assert.deepEqual(snapshot(), finished)
  for (const [path, contents] of originals) { assert.equal(read(path), contents, path) }

  // Уже обновлённый до 0.2.0 workspace должен выполнить новый шаг для снимка правил.
  const agentsV020 = readFileSync(join(previousAssets, 'agents-0.2.0.base.md'))
  write(agentsPath, agentsV020)
  save(manifestPath, {
    ...finalized,
    starterVersion: '0.2.0',
    pluginVersion: '0.2.0',
    templateVersion: '0.1.6',
    compatibility: { ...finalized.compatibility, [plugin]: '0.2.0' },
    managedFiles: finalized.managedFiles.map((entry) =>
      entry.path === agentsPath
        ? { ...entry, sha256: hash(agentsV020) }
        : entry
    ),
    completedMigrations: [steps[0], 'refresh-managed-agents'],
  })
  nx(...runMigrations)
  nx(...finalize, '--checks-passed')
  assert.equal(read(agentsPath), targetAgents)
  assert.equal(json(manifestPath).starterVersion, targetVersion)
  assert.equal(json(manifestPath).templateVersion, '0.1.6')
  for (const [path, contents] of originals) { assert.equal(read(path), contents, path) }

  if (database) { database('verify') }
  console.log('Переход с пользовательскими правками, повтор и возобновление пройдены.')
  rmSync(join(workspace, 'migrations.json'))
}
