import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { collectProfile, planDeployment, validateProfile } from './files/profile.mjs'

const preview = {
  schemaVersion: 1,
  projectId: 'portfolio',
  environment: 'preview',
  ssh: { host: 'vps.example.test', user: 'ubuntu', port: 22, identity: 'agent' },
  access: { mode: 'tunnel', proxy: 'none' },
  database: 'none',
}

describe('профиль VPS', () => {
  it('для первого preview спрашивает только подключение, если приняты стандартные настройки', async () => {
    const questions: string[] = []
    const profile = await collectProfile(
      async (label: string) => {
        questions.push(label)
        return label.startsWith('SSH host') ? preview.ssh.host : ''
      },
      'portfolio',
      undefined,
      'preview',
      true,
    )
    expect(questions).toEqual(['SSH host, IP или alias', 'SSH user', 'Изменить параметры превью? Введи «да»'])
    expect(profile).toEqual(preview)
  })

  it('в первом preview позволяет выбрать параметры SSH и PostgreSQL', async () => {
    const answers: Record<string, string> = {
      'SSH host, IP или alias': preview.ssh.host,
      'SSH user': 'operator',
      'Изменить параметры превью? Введи «да»': 'да',
      'ID проекта': 'portfolio-second',
      'SSH port': '2222',
      'SSH identity (agent / config / file)': 'file',
      'Путь к файлу SSH identity': '/tmp/preview-key',
      'База (none / postgres-compose / postgres-external)': 'postgres-external',
      'Имя внешней базы': 'customer',
    }
    const profile = await collectProfile(
      async (label: string) => {
        expect(answers).toHaveProperty(label)
        return answers[label]!
      },
      'portfolio',
      undefined,
      'preview',
      true,
    )
    expect(profile).toMatchObject({
      projectId: 'portfolio-second',
      environment: 'preview',
      ssh: { host: preview.ssh.host, user: 'operator', port: 2222, identity: 'file', identityFile: '/tmp/preview-key' },
      access: preview.access,
      database: 'postgres-external',
      databaseName: 'customer',
    })
  })

  it('передаёт значения мастера следующей стадии без редактирования JSON', async () => {
    const profile = await collectProfile(
      async (label: string) => label.startsWith('SSH host') ? preview.ssh.host : '',
      'portfolio',
    )
    expect(profile).toEqual(preview)
    const plan = planDeployment('web', profile)
    expect(plan).toMatchObject({
      application: 'web',
      composeProject: 'portfolio-preview',
      ssh: preview.ssh,
      database: 'none',
    })
    expect(plan.steps).toEqual([
      'ssh-preflight',
      'build-image',
      'upload-image',
      'start-compose',
      'open-ssh-tunnel',
      'check-health',
    ])
  })

  it('отклоняет посторонние поля, ошибочный порт и production без домена', () => {
    expect(() => validateProfile({ ...preview, ssh: { ...preview.ssh, password: 'synthetic' } })).toThrow('SSH')
    expect(() => validateProfile({ ...preview, ssh: { ...preview.ssh, port: 65536 } })).toThrow('SSH port')
    expect(() => validateProfile({ ...preview, ssh: { ...preview.ssh, host: '-oProxyCommand' } })).toThrow('SSH host')
    expect(() => validateProfile({ ...preview, environment: 'production' })).toThrow('Доступ')
    expect(() =>
      validateProfile({ ...preview, access: { mode: 'domain', domain: 'app.example.test', proxy: 'external' } })
    ).toThrow('Доступ')
  })

  it('сохраняет два независимых профиля, отклоняет конфликт и не раскрывает путь к ключу в плане', () => {
    const root = mkdtempSync(join(tmpdir(), 'letar-deploy-profile-'))
    const scripts = join(root, 'scripts', 'deploy')
    mkdirSync(scripts, { recursive: true })
    mkdirSync(join(root, 'deploy'))
    for (
      const file of [
        'deploy.mjs',
        'profile.mjs',
        'vps.mjs',
        'vps.sh',
        'release.mjs',
        'release.sh',
        'preview.mjs',
        'ingress.mjs',
      ]
    ) {
      copyFileSync(new URL('./files/' + file, import.meta.url), join(scripts, file))
    }
    writeFileSync(join(root, 'deploy', 'deployment.json'), '{"project":"web"}')
    const source = join(root, 'input profile.json')
    const selected = join(root, 'deploy', 'profiles', 'preview.json')
    const other = join(root, 'deploy', 'profiles', 'production.json')
    const call = (...args: string[]) =>
      spawnSync(process.execPath, [join(scripts, 'deploy.mjs'), ...args], { cwd: root, encoding: 'utf8' })
    writeFileSync(source, JSON.stringify(preview))
    expect(call('deploy').stderr).toContain('Для мастера нужен терминал')
    expect(call('apply', '--confirm', 'test').stderr).toContain('явно укажи --profile или --from')
    expect(call('apply', '--from', source).stderr).toContain('передай --confirm')
    expect(existsSync(selected)).toBe(false)
    expect(call('init', '--from', source).status).toBe(1)
    expect(existsSync(selected)).toBe(false)
    expect(call('init', '--from', source, '--yes').status).toBe(0)
    expect(call('init', '--profile', 'duplicate', '--from', source, '--yes').stderr).toContain('имя Compose')
    const identityFile = join(root, 'synthetic identity')
    writeFileSync(identityFile, 'TEST_KEY_MATERIAL')
    const production = {
      ...preview,
      environment: 'production',
      ssh: { ...preview.ssh, identity: 'file', identityFile },
      access: { mode: 'domain', domain: 'app.example.test', proxy: 'external' },
      database: 'postgres-compose',
    }
    writeFileSync(source, JSON.stringify(production))
    expect(call('init', '--profile', 'production', '--from', source, '--yes').status).toBe(0)
    const before = readFileSync(other, 'utf8')
    const output = call('plan', '--profile', 'production', '--json')
    expect(output.status).toBe(0)
    expect(JSON.parse(output.stdout)).toMatchObject({
      composeProject: 'portfolio-production',
      ssh: { identity: 'file' },
      access: production.access,
      database: 'postgres-compose',
      databaseName: 'letar',
      databaseMajor: 17,
    })
    expect(output.stdout).not.toContain('synthetic identity')
    expect(before).not.toContain('TEST_KEY_MATERIAL')
    writeFileSync(source, JSON.stringify({ ...preview, ssh: { ...preview.ssh, port: 2222 } }))
    const update = call('init', '--from', source, '--yes')
    expect(update.status).toBe(0)
    expect(update.stdout).toMatch(/До изменения:[\s\S]*порт 22,[\s\S]*Новые параметры:[\s\S]*порт 2222,/)
    expect(readFileSync(other, 'utf8')).toBe(before)
  })

  it('показывает имя внешней базы, ожидаемую версию и порядок миграции', () => {
    const external = { ...preview, database: 'postgres-external', databaseName: 'customer_app' }
    expect(planDeployment('web', external)).toMatchObject({
      database: 'postgres-external',
      databaseName: 'customer_app',
      databaseMajor: 17,
      steps: [
        'ssh-preflight',
        'build-image',
        'upload-image',
        'prepare-database',
        'backup-database',
        'migrate-database',
        'start-compose',
        'open-ssh-tunnel',
        'check-health',
      ],
    })
    expect(() => validateProfile({ ...external, databaseName: 'postgresql://test@localhost/app' })).toThrow('имя базы')
    expect(validateProfile({ ...preview, database: 'postgres' }).database).toBe('postgres-compose')
  })
})
