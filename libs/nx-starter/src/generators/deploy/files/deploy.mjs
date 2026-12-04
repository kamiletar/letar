import { mkdir, mkdtemp, open, readdir, readFile, rename, rm, rmdir, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { collectProfile, planDeployment, validateName, validateProfile } from './profile.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const profiles = join(root, 'deploy', 'profiles')
const print = (line) => process.stdout.write(line + '\n')

const help = `bun run deploy:init [--profile <имя>] [--from <JSON> --yes]
bun run deploy:plan [--profile <имя> | --from <JSON>] [--json]

По умолчанию профиль preview, файл deploy/profiles/preview.json.
SSH: agent использует SSH-агент, config — настройки OpenSSH, file — путь к уже существующему файлу ключа.
При запросе пароля OpenSSH принимает его в терминале. Профиль хранит только настройки и путь к ключу в режиме file.
Мастер и локальный план выполняются без сетевого подключения.`

async function load(path, optional = false) {
  let contents
  try {
    contents = await readFile(path, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT' && optional) { return undefined }
    if (error.code === 'ENOENT') {
      throw new Error('Профиль не найден. Запусти deploy:init или укажи --from.', { cause: error })
    }
    throw new Error('Не удалось прочитать файл профиля.', { cause: error })
  }
  try {
    return validateProfile(JSON.parse(contents.replace(/^\uFEFF/, '')))
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('Файл профиля должен содержать корректный JSON.', { cause: error })
    }
    throw error
  }
}

async function verifyIdentity(profile) {
  if (profile.ssh.identity !== 'file') { return }
  const file = await stat(profile.ssh.identityFile).catch(() => undefined)
  if (!file?.isFile()) { throw new Error('Выбранный файл SSH identity не найден на этой машине.') }
}

function describe(plan) {
  return [
    `Приложение: ${plan.application} · окружение: ${plan.environment}`,
    `Compose: ${plan.composeProject}`,
    `SSH: ${plan.ssh.user} @ ${plan.ssh.host}, порт ${plan.ssh.port}, режим ${plan.ssh.identity}`,
    `Доступ: ${plan.access.domain ?? 'SSH-туннель'}, прокси: ${plan.access.proxy}, база: ${plan.database}`,
    'Этапы выпуска: ' + plan.steps.map((step) => stageLabels[step]).join(' → '),
  ].join('\n')
}

function showChanges(manifest, profile, previous) {
  if (previous) { print('До изменения:\n' + describe(planDeployment(manifest.project, previous))) }
  print('Новые параметры:\n' + describe(planDeployment(manifest.project, profile)))
  if (previous && profile.ssh.identityFile !== previous.ssh.identityFile) {
    print('Ссылка на локальный SSH identity изменится.')
  }
}

const stageLabels = {
  'ssh-preflight': 'проверка VPS',
  'build-image': 'сборка образа',
  'upload-image': 'передача образа',
  'prepare-database': 'подготовка БД',
  'start-compose': 'запуск Compose',
  'verify-domain': 'проверка домена',
  'open-ssh-tunnel': 'SSH-туннель',
  'check-health': 'проверка HTTP',
}

async function save(name, value, previous, manifest) {
  const path = join(profiles, name + '.json')
  const next = planDeployment(manifest.project, value)
  await mkdir(profiles, { recursive: true })
  const lockPath = join(profiles, '.write-lock')
  const lock = await open(lockPath, 'wx').catch((error) => {
    if (error.code === 'EEXIST') {
      throw new Error('Другой процесс сохраняет профиль. Повтори команду после его завершения.')
    }
    throw error
  })
  let staging
  try {
    if (JSON.stringify(await load(path, true)) !== JSON.stringify(previous)) {
      throw new Error('Профиль уже изменился. Открой его заново и проверь изменения.')
    }
    for (const entry of await readdir(profiles, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.json') || entry.name === name + '.json') { continue }
      const peer = planDeployment(manifest.project, await load(join(profiles, entry.name)))
      if (peer.composeProject === next.composeProject && peer.ssh.host.toLowerCase() === next.ssh.host.toLowerCase()) {
        throw new Error('На этом SSH host другое сохранённое окружение уже использует такое имя Compose.')
      }
    }
    staging = await mkdtemp(join(profiles, '.write-'))
    const temporary = join(staging, 'profile.json')
    await writeFile(temporary, JSON.stringify(value, null, 2) + '\n', { mode: 0o600 })
    await rename(temporary, path)
  } finally {
    await lock.close()
    await rm(lockPath, { force: true })
    if (staging) {
      await rm(join(staging, 'profile.json'), { force: true })
      await rmdir(staging)
    }
  }
}

async function main() {
  const [command, ...args] = process.argv.slice(2)
  const { values } = parseArgs({
    args,
    options: {
      profile: { type: 'string' },
      from: { type: 'string' },
      json: { type: 'boolean' },
      yes: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (values.help || command === '--help') {
    print(help)
    return
  }
  if (command !== 'init' && command !== 'plan') { throw new Error(help) }
  const manifest = JSON.parse(await readFile(join(root, 'deploy', 'deployment.json'), 'utf8'))
  const name = validateName(values.profile ?? 'preview', 'Имя профиля')
  const path = join(profiles, name + '.json')
  if (command === 'plan') {
    if (values.yes || values.profile && values.from) {
      throw new Error('Используй --profile или --from для deploy:plan.')
    }
    const plan = planDeployment(manifest.project, await load(values.from ?? path))
    print(values.json ? JSON.stringify(plan, null, 2) : describe(plan))
    return
  }
  if (values.json || Boolean(values.from) !== Boolean(values.yes)) {
    throw new Error('Для автоматического сохранения передай --from <JSON> и --yes вместе.')
  }
  const previous = await load(path, true)
  if (values.from) {
    const profile = await load(values.from)
    await verifyIdentity(profile)
    showChanges(manifest, profile, previous)
    await save(name, profile, previous, manifest)
  } else {
    if (!process.stdin.isTTY) { throw new Error('Нужен интерактивный терминал или --from <JSON> --yes.') }
    const prompt = createInterface({ input: process.stdin, output: process.stdout })
    const controller = new AbortController()
    const cancel = () => controller.abort()
    prompt.on('SIGINT', cancel)
    prompt.on('close', cancel)
    async function ask(label, suggested, hideDefault = false) {
      const hint = suggested ? ` [${hideDefault ? 'сохранить прежнее значение' : suggested}]` : ''
      return prompt.question(`${label}${hint}: `, { signal: controller.signal })
    }
    try {
      const workspace = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
      const profile = await collectProfile(
        (label, suggested) => ask(label, suggested, label === 'Путь к файлу SSH identity'),
        workspace.name,
        previous,
        name === 'production' ? 'production' : 'preview',
      )
      await verifyIdentity(profile)
      showChanges(manifest, profile, previous)
      if ((await ask('Сохранить профиль? Введи «да»', 'нет')).trim().toLowerCase() !== 'да') {
        print('Сохранение отменено.')
        return
      }
      await save(name, profile, previous, manifest)
    } catch (error) {
      if (controller.signal.aborted) {
        print('Сохранение отменено.')
        return
      }
      throw error
    } finally {
      prompt.close()
    }
  }
  print(`Профиль сохранён в deploy/profiles/${name}.json.`)
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
