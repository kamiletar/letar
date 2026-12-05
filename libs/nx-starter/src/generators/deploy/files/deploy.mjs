import { mkdir, mkdtemp, open, readdir, readFile, rename, rm, rmdir, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { inspectRoute, routeText } from './ingress.mjs'
import { openPreview } from './preview.mjs'
import { collectProfile, planDeployment, validateName, validateProfile } from './profile.mjs'
import { runRelease, sourceState, withLocalRelease } from './release.mjs'
import { deploymentPort, inspectVps, listenPort } from './vps.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const profiles = join(root, 'deploy', 'profiles')
const print = (line) => process.stdout.write(line + '\n')

const help = `bun run deploy:init [--profile <имя>] [--from <JSON> --yes]
bun run deploy:plan [--profile <имя> | --from <JSON>] [--remote] [--listen-port <порт>] [--json]
bun run deploy:bootstrap [--profile <имя> | --from <JSON>] [--listen-port <порт>] [--yes]
bun run deploy [--profile <имя>] [--listen-port <порт>] [--local-port <порт>] [--schema-compatible <id>]
bun run deploy:apply [--profile <имя> | --from <JSON>] [--listen-port <порт>] [--schema-compatible <id>] [--dry-run | --confirm <id>]
bun run deploy:status [--profile <имя> | --from <JSON>] [--json]
bun run deploy:open [--profile <имя> | --from <JSON>] [--local-port <порт>]
bun run deploy:route [--profile <имя> | --from <JSON>] [--dry-run | --confirm <id>] [--json]
bun run deploy:rollback [--profile <имя> | --from <JSON>] [--confirm <id>]

По умолчанию профиль preview, файл deploy/profiles/preview.json.
При первом bun run deploy мастер предложит закрытое превью с SSH-агентом, портом 22 и без базы.
SSH: agent использует SSH-агент, config — настройки OpenSSH, file — путь к уже существующему файлу ключа.
При запросе пароля OpenSSH принимает его в терминале. Профиль хранит только настройки и путь к ключу в режиме file.
Мастер и локальный план выполняются без сети. --remote проверяет VPS по SSH.
bootstrap готовит рабочую область и устанавливает отсутствующие Docker/Compose после подтверждения.`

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
    ...(plan.listenPort !== undefined ? [`Порт на VPS: ${plan.listenPort || 'выбирает Docker'}`] : []),
    ...(plan.databaseName === undefined ? [] : [`PostgreSQL ${plan.databaseMajor} · база ${plan.databaseName}`]),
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
  'backup-database': 'проверка резервной копии PostgreSQL',
  'migrate-database': 'одноразовая миграция PostgreSQL',
  'start-compose': 'запуск Compose',
  'verify-domain': 'проверка домена',
  'open-ssh-tunnel': 'SSH-туннель',
  'check-health': 'проверка HTTP',
}

const hostChanges = {
  'install-docker': 'установить Docker Engine и Compose из официального apt-репозитория Docker',
  'install-compose': 'установить Compose из уже настроенного официального apt-репозитория Docker',
  'create-workspace': 'создать рабочую область в домашнем каталоге SSH-пользователя',
}

function describeHost(host) {
  return [
    `VPS: ${host.os} ${host.osVersion} ${host.architecture}`,
    `Каталог: ${host.workspace} · ${host.workspaceStatus}`,
    `Docker: ${host.docker} (${host.dockerAccess}), Compose: ${host.compose}, имя проекта: ${host.composeProject}`,
    `Доступ для установки: ${host.sudo} · порт: ${host.port}`,
    `Свободно: ${Math.floor(host.freeKiB / 1024)} МиБ в рабочей области, ${
      Math.floor(host.dockerFreeKiB / 1024)
    } МиБ для Docker`,
    ...host.issues,
    ...host.changes.map((change) => 'Нужно ' + hostChanges[change] + '.'),
  ].join('\n')
}

async function prepareVps(profile, options, yes) {
  const before = await inspectVps(profile, options)
  print(describeHost(before))
  if (!before.canBootstrap) { throw new Error('Сначала устрани найденные ограничения VPS.') }
  if (before.ready) {
    print('VPS уже готов.')
    return true
  }
  if (before.changes.some((change) => change.startsWith('install-'))) {
    print('Для установки понадобятся root или sudo -n. Доступ к Docker даёт широкие права на хосте.')
  }
  if (!yes) {
    if (!options.interactive) { throw new Error('Подтверди запуск в терминале или передай --yes.') }
    const prompt = createInterface({ input: process.stdin, output: process.stdout })
    try {
      if ((await prompt.question('Подготовить VPS? Введи «да» [нет]: ')).trim().toLowerCase() !== 'да') {
        print('Подготовка отменена.')
        return false
      }
    } finally {
      prompt.close()
    }
  }
  const after = await inspectVps(profile, { ...options, bootstrap: before.changes })
  print(describeHost(after))
  if (!after.ready) { throw new Error('VPS ещё не готов. Проверь результат установки и повтори deploy:plan --remote.') }
  print('VPS готов к выпуску.')
  return true
}

function printStatus(status, json) {
  if (json) {
    print(JSON.stringify(status, null, 2))
    return
  }
  print([
    `Активная ревизия: ${status.active?.sha ?? 'нет'} · образ: ${status.active?.imageId ?? '—'}`,
    ...(status.active ? ['ID активного релиза: ' + status.active.id] : []),
    `Предыдущая ревизия: ${status.previous?.sha ?? 'нет'} · образ: ${status.previous?.imageId ?? '—'}`,
    `Проверка: ${status.health} · обновление: ${status.updatedAt ?? '—'}`,
    ...(status.database
      ? [
        `PostgreSQL: ${status.database.phase} · выпуск: ${status.database.release ?? '—'} · SHA-256 копии: ${
          status.database.backupSha256 ?? '—'
        }`,
      ]
      : []),
    ...(status.address ? [`Адрес на VPS: http://${status.address}`] : []),
    ...(status.route ? [routeText(status.route)] : []),
  ].join('\n'))
}

async function confirmRelease(release, options, confirmation, promptText) {
  if (confirmation !== undefined) {
    if (confirmation !== release.id) { throw new Error('Подтверждение относится к другой ревизии. Проверь ID плана.') }
    return true
  }
  if (!options.interactive) { throw new Error('Для автоматического выпуска передай --confirm с ID показанного плана.') }
  const prompt = createInterface({ input: process.stdin, output: process.stdout })
  try {
    const expected = release.sha.startsWith('local-') ? 'да' : release.sha.slice(0, 12)
    return (await prompt.question(`${promptText} Введи «${expected}»: `)).trim().toLowerCase() === expected
  } finally {
    prompt.close()
  }
}

async function handleRoute(manifest, profile, options, values, allowUnready = false) {
  const route = await inspectRoute(manifest, profile, options)
  print(values.json ? JSON.stringify(route, null, 2) : routeText(route))
  if (values['dry-run'] || route.state === 'external' || route.state === 'configured') { return }
  if (route.state !== 'ready') {
    if (!allowUnready) { throw new Error('Для настройки маршрута сначала устрани найденный конфликт.') }
    return
  }
  if (
    !await confirmRelease({ id: route.id, sha: 'local-' + route.id }, options, values.confirm, 'Настроить Caddy?')
  ) {
    print('Настройка отменена.')
    return
  }
  await runRelease(manifest, profile, options, 'route-apply', { confirmation: route.id })
  print(routeText(await inspectRoute(manifest, profile, options)))
}

async function handleRelease(command, manifest, profile, options, values) {
  if (profile.environment === 'production' && !values.profile && !values.from) {
    throw new Error('Явно выбери production-профиль или файл настроек.')
  }
  if (options.schemaCompatible && profile.database === 'none') {
    throw new Error('--schema-compatible используется с PostgreSQL.')
  }
  if (command === 'status') {
    const status = await runRelease(manifest, profile, options, 'status')
    if (profile.environment === 'production' && status.active) {
      status.route = await inspectRoute(manifest, profile, options)
    }
    printStatus(status, values.json)
    return
  }
  if (command === 'open') {
    const status = await runRelease(manifest, profile, options, 'status')
    await openPreview(manifest, profile, options, status, print)
    return
  }
  if (command === 'route') {
    await handleRoute(manifest, profile, options, values)
    return
  }
  if (command === 'rollback') {
    const status = await runRelease(manifest, profile, options, 'status')
    if (!status.previous) { throw new Error('Предыдущий проверенный релиз отсутствует.') }
    printStatus(status)
    print('ID плана отката: ' + status.previous.id)
    if (!(await confirmRelease(status.previous, options, values.confirm, 'Откатить релиз?'))) {
      print('Откат отменён.')
      return
    }
    printStatus(await runRelease(manifest, profile, options, 'rollback', status))
    return
  }
  if (profile.environment === 'production' && !(await sourceState(root))) {
    throw new Error('Production требует чистый Git checkout и зафиксированный исходный SHA.')
  }
  if (command === 'deploy') {
    if (!(await prepareVps(profile, options, false))) { return }
  } else {
    const host = await inspectVps(profile, options)
    if (!host.ready) {
      print(describeHost(host))
      throw new Error('Выполни deploy:bootstrap или запусти bun run deploy в терминале.')
    }
  }
  const status = await withLocalRelease(root, manifest, profile, options, async (release, pack) => {
    print(describe({ ...release.plan, listenPort: release.port }))
    print(`Ревизия: ${release.source}\nОбраз: ${release.imageId}\nID плана: ${release.id}`)
    if (options.schemaCompatible) {
      print('Подтверждена совместимость текущего образа с миграцией: ' + options.schemaCompatible)
    }
    if (values['dry-run']) { return }
    if (
      !(await confirmRelease(
        { id: release.id, sha: release.source },
        options,
        values.confirm,
        'Выпустить эту ревизию?',
      ))
    ) {
      print('Выпуск отменён.')
      return
    }
    return runRelease(manifest, profile, options, 'apply', { ...release, archive: await pack() })
  })
  if (!status) { return }
  printStatus(status)
  if (profile.environment === 'preview') {
    if (command === 'deploy') {
      await openPreview(manifest, profile, options, status, print)
    } else {
      print('Для локальной ссылки запусти bun run deploy:open с тем же профилем.')
    }
  } else if (command === 'deploy') {
    await handleRoute(manifest, profile, options, values, true)
  } else {
    print('Для подключения домена запусти bun run deploy:route с тем же профилем.')
  }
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
      remote: { type: 'boolean' },
      'listen-port': { type: 'string' },
      'local-port': { type: 'string' },
      'dry-run': { type: 'boolean' },
      'schema-compatible': { type: 'string' },
      confirm: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  })
  if (values.help || command === '--help') {
    print(help)
    return
  }
  const releaseCommand = ['deploy', 'apply', 'status', 'rollback', 'open', 'route'].includes(command)
  if (!releaseCommand && !['init', 'plan', 'bootstrap'].includes(command)) { throw new Error(help) }
  const manifest = JSON.parse(await readFile(join(root, 'deploy', 'deployment.json'), 'utf8'))
  const name = validateName(values.profile ?? 'preview', 'Имя профиля')
  const path = join(profiles, name + '.json')
  if (releaseCommand) {
    if (
      values.yes || values.remote || values.json && !['status', 'route'].includes(command)
      || values['dry-run'] && !['apply', 'route'].includes(command)
      || values.confirm && !['apply', 'rollback', 'route'].includes(command) || values.profile && values.from
      || values.json && command === 'route' && !values['dry-run']
      || values['listen-port'] !== undefined && !['apply', 'deploy'].includes(command)
      || values['local-port'] !== undefined && !['open', 'deploy'].includes(command)
      || values['schema-compatible'] !== undefined && !['apply', 'deploy'].includes(command)
    ) { throw new Error(help) }
    const options = {
      interactive: Boolean(process.stdin.isTTY && !values.json),
      port: listenPort(values['listen-port']),
      localPort: listenPort(values['local-port']),
      schemaCompatible: values['schema-compatible'],
    }
    if (options.schemaCompatible !== undefined && !/^[0-9a-f]{64}$/.test(options.schemaCompatible)) {
      throw new Error('--schema-compatible ожидает полный ID активного релиза.')
    }
    if (command === 'deploy' && !options.interactive) {
      throw new Error('Для мастера нужен терминал. В автоматизации используй deploy:apply.')
    }
    if (command === 'apply' && !options.interactive) {
      if (!values.profile && !values.from) {
        throw new Error('Для автоматического выпуска явно укажи --profile или --from.')
      }
      if (!values['dry-run'] && !values.confirm) {
        throw new Error('Для автоматического выпуска передай --confirm с ID показанного плана.')
      }
    }
    let profile = await load(values.from ?? path, command === 'deploy' && !values.from)
    if (!profile) { profile = await initialize(name, manifest, values, undefined, name === 'preview') }
    if (profile) {
      options.port = deploymentPort(profile, values['listen-port'])
      if (values['local-port'] !== undefined && profile.environment !== 'preview') {
        throw new Error('--local-port используется с закрытым preview-профилем.')
      }
      await verifyIdentity(profile)
      await handleRelease(command, manifest, profile, options, values)
    }
    return
  }
  if (
    values.confirm || values['dry-run'] || values['schema-compatible'] !== undefined
    || values['local-port'] !== undefined
  ) { throw new Error(help) }
  if (command === 'plan' || command === 'bootstrap') {
    if (values.profile && values.from) { throw new Error('Используй --profile или --from.') }
    const profile = await load(values.from ?? path)
    if (command === 'plan' && values.yes || command === 'bootstrap' && (values.remote || values.json)) {
      throw new Error(help)
    }
    const port = deploymentPort(profile, values['listen-port'])
    const options = { interactive: Boolean(process.stdin.isTTY && !values.json), port }
    if (command === 'bootstrap') {
      await verifyIdentity(profile)
      await prepareVps(profile, options, values.yes)
      return
    }
    if (!values.remote && values['listen-port'] !== undefined) {
      throw new Error('--listen-port используется с --remote.')
    }
    const plan = { ...planDeployment(manifest.project, profile), listenPort: port }
    if (!values.remote) {
      print(values.json ? JSON.stringify(plan, null, 2) : describe(plan))
      return
    }
    await verifyIdentity(profile)
    const host = await inspectVps(profile, options)
    print(values.json ? JSON.stringify({ ...plan, host }, null, 2) : describe(plan) + '\n\n' + describeHost(host))
    if (!host.ready) { process.exitCode = 2 }
    return
  }
  if (
    values.json || values.remote || values['listen-port'] !== undefined || Boolean(values.from) !== Boolean(values.yes)
  ) {
    throw new Error('Для автоматического сохранения передай --from <JSON> и --yes вместе.')
  }
  await initialize(name, manifest, values, await load(path, true))
}

async function initialize(name, manifest, values, previous, quickPreview = false) {
  let profile
  if (values.from) {
    profile = await load(values.from)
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
      profile = await collectProfile(
        (label, suggested) => ask(label, suggested, label === 'Путь к файлу SSH identity'),
        workspace.name,
        previous,
        name === 'production' ? 'production' : 'preview',
        quickPreview,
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
  return profile
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
