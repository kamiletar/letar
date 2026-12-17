import { output, readJson, type Tree, writeJson } from '@nx/devkit'
import release from '../compatibility/compatibility.json' with { type: 'json' }
import { hasPackageInput } from '../migrations/record-package-input.js'
import { normalizeLines, targetAgents } from '../migrations/refresh-agents.js'
import {
  agentsPath,
  agentsStep,
  assertTargetInstalled,
  configStep,
  managedFile,
  manifestPath,
  packageName,
  readStarter,
  sha256,
  targetCompatibility,
  targetVersion,
} from './manifest.js'

const steps = [
  [configStep, 'nx.json: включает package.json в namedInputs.shared для инвалидации кэша'],
  [agentsStep, 'заменяет .letar/AGENTS.base.md после сравнения с baseline'],
] as const

export function upgradePlan(tree: Tree) {
  const manifest = readStarter(tree)
  assertTargetInstalled(tree)
  output.log({
    title: `Letar ${manifest.starterVersion} → ${targetVersion}`,
    bodyLines: [
      `Node ${release.upgrade.node}, проверенный Nx ${release.dependencies.nx}`,
      'Проверенная связка пакетов:',
      JSON.stringify(targetCompatibility, null, 2),
    ],
  })
  if (manifest.starterVersion === targetVersion) {
    output.log({ title: 'Манифест уже на целевой версии.' })
    return
  }
  output.log({
    title: 'Миграции и ручные шаги',
    bodyLines: [
      ...steps.map(([step, description]) =>
        `${manifest.completedMigrations.includes(step) ? 'Готово' : 'Ожидает'}: ${step} — ${description}`
      ),
      'Проектные настройки form-mcp добавляются без замены существующего сервера с этим именем.',
      'Навыки Starter читают базу из пакета и дополнения из docs/skills/. Изменённые SKILL.md и AGENTS.md сохраняются.',
      'Сохрани рабочий checkpoint. Проверь изменения package.json и порядок в migrations.json.',
      'Выполни bun run nx migrate --run-migrations --agentic=false --create-commits=false --skip-install.',
      'При конфликте сохрани локальные правки, выполни указанный ручной шаг и повтори ту же команду.',
      'После миграций выполни bun install, чтобы обновить lockfile и установленные зависимости.',
      'Отформатируй сгенерированный migrations.json: bun run format migrations.json.',
      'Выполни команды проверки из README. Если в package.json есть generate, выполни bun run generate перед проверками.',
      'После успешных проверок: bun run nx g @letar/nx:upgrade-finalize --checks-passed.',
      'Проверь diff и зафиксируй его. Для БД используй отдельный план с резервной копией и db:migrate.',
    ],
  })
}

export function upgradeFinalize(tree: Tree, { checksPassed }: { checksPassed?: boolean }) {
  const manifest = readStarter(tree)
  assertTargetInstalled(tree)
  if (manifest.starterVersion === targetVersion) { return }
  if (!checksPassed) {
    throw new Error('Выполни проверки из README, затем повтори с --checks-passed.')
  }
  const pending = release.upgrade.steps.filter((step) => !manifest.completedMigrations.includes(step))
  if (pending.length) { throw new Error(`Выполни миграции Nx: ${pending.join(', ')}.`) }
  const current = tree.read(agentsPath)
  if (!current || !normalizeLines(current).equals(normalizeLines(targetAgents())) || !hasPackageInput(tree)) {
    throw new Error(`Проверь результат миграций в ${agentsPath} и nx.json. Версия манифеста пока не обновлена.`)
  }
  const declared = readJson<{ devDependencies?: Record<string, string> }>(tree, 'package.json')
  if (declared.devDependencies?.nx !== release.dependencies.nx || !declared.devDependencies[packageName]) {
    throw new Error(`Проверь реальные записи nx и ${packageName} в devDependencies.`)
  }
  for (const path of ['package.json', 'nx.json']) {
    managedFile(manifest, path, 'merge').sha256 = sha256(tree.read(path)!)
  }
  managedFile(manifest, agentsPath, 'replace-if-unmodified').sha256 = sha256(current)
  writeJson(tree, manifestPath, {
    ...manifest,
    starterVersion: targetVersion,
    pluginVersion: targetVersion,
    compatibility: targetCompatibility,
  })
}
