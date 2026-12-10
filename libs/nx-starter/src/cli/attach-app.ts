#!/usr/bin/env node
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { projectSkillName, workspaceProjectSkill } from '../generators/skills/project-skill.js'
import { projectLocation } from '../utils/tree.js'

function git(...args: string[]) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}

function submoduleConfig(root: string) {
  if (!existsSync('.gitmodules')) { return undefined }
  const entries = git('config', '--file', '.gitmodules', '--null', '--list').split('\0')
  const key = entries.find((entry) => entry.startsWith('submodule.') && entry.endsWith(`.path\n${root}`))
  return key?.slice(0, -`.path\n${root}`.length)
}

function attachApp(project: string, remote?: string) {
  const { directory: root } = projectLocation(project, 'starter', 'apps')
  if (!existsSync('.letar/starter.json') || git('rev-parse', '--show-prefix')) {
    throw new Error('Запусти команду из корня Git-репозитория Letar Starter.')
  }
  const config = submoduleConfig(root)
  if (config) {
    if (remote && git('config', '--file', '.gitmodules', '--get', `${config}.url`) !== remote) {
      throw new Error(`Для ${root} уже зарегистрирован другой URL.`)
    }
    const status = git('submodule', 'status', '--', root)
    if (!status) { throw new Error(`Проверь gitlink ${root} в индексе.`) }
    if (status.startsWith('-')) { git('submodule', 'update', '--init', '--', root) }
  } else {
    if (!remote) { throw new Error(`Укажи Git URL для ${root}.`) }
    if (existsSync(root)) { throw new Error(`Путь ${root} уже занят.`) }
    git('submodule', 'add', '--', remote, root)
  }
  const name = projectSkillName(project)
  for (const client of ['.agents', '.claude']) {
    const path = `${client}/skills/${name}/SKILL.md`
    if (existsSync(path)) { continue }
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, workspaceProjectSkill(root, name), { flag: 'wx' })
  }
  process.stdout.write(`${root} подключён. Навык workspace: ${name}.\n`)
}

const [project, remote, ...rest] = process.argv.slice(2)
const usage = 'Использование: bun run letar-attach-app <имя> [git-url]'
try {
  if (project === '--help') { process.stdout.write(`${usage}\n`) }
  else {
    if (!project || rest.length) { throw new Error(usage) }
    attachApp(project, remote)
  }
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = 1
}
