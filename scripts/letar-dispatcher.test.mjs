import { afterEach, beforeEach, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readMail } from './letar-dispatcher-mail.mjs'
import { dispatch, readQueues, remoteHead } from './letar-dispatcher.mjs'

let root
const configs = ['tasks/tasks.json']
const list = () => readQueues(root, configs)
function card(id, status, blocked = [], dir = 'tasks') {
  writeFileSync(
    join(root, dir, id + '-sample.md'),
    [
      '---',
      'id: ' + id,
      'title: SECRET',
      'status: ' + status,
      'size: S',
      'priority: 3',
      'created: 2026-12-02',
      'owner: alice@example.invalid',
      'area: SECRET',
      'blocked_by: ' + JSON.stringify(blocked),
      '---',
      '## Итог',
      'SECRET',
      '',
    ].join('\n'),
  )
}
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'dispatcher-'))
  mkdirSync(join(root, 'tasks/done/2026-12'), { recursive: true })
  writeFileSync(join(root, configs[0]), JSON.stringify({ project: 'letar', prefix: 'LT' }))
  card('LT-001', 'done', [], 'tasks/done/2026-12')
  card('LT-002', 'ready', ['LT-001'])
  card('LT-003', 'ready', ['LT-099'])
  card('LT-004', 'blocked', ['kami: SECRET'])
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

test('очередь учитывает архив, отсутствующие зависимости и блокеры без исходных строк', async () => {
  const snapshot = list()
  const data = await dispatch(['queue', 'letar'], { snapshot: () => snapshot })
  expect(data.counts.available).toBe(1)
  expect(data.counts.waiting).toBe(2)
  expect(data.items[0].id).toBe('LT-002')
  expect(JSON.stringify(data)).not.toMatch(/SECRET|alice|example/)
  expect((await dispatch(['task', 'LT-001'], { snapshot: () => snapshot })).status).toBe('done')
})
test('диспетчер отвергает лишние аргументы до чтения', async () => {
  let called = false
  for (
    const args of [
      [],
      ['show', 'LT-001'],
      ['new', 'letar'],
      ['queue', '../apps'],
      ['task', 'LT-001;dir'],
      ['task', 'LT-001', '--root', 'C:/'],
      ['mail', 'other'],
      ['mail', 'repo-dev', 'other'],
      ['github', 'https://example.invalid'],
      ['projects', '--help'],
    ]
  ) {
    await expect(dispatch(args, {
      snapshot: () => {
        called = true
      },
    })).rejects.toThrow()
  }
  expect(called).toBe(false)
})
test('неизвестный проект, чужой префикс и дубликаты не обходят реестр', async () => {
  await expect(dispatch(['queue', 'unknown'], { snapshot: list })).rejects.toThrow()
  expect(() => readQueues(root, ['../tasks/tasks.json'])).toThrow()
  card('AB-010', 'ready')
  expect(list).toThrow()
})
test('двойной номер останавливает чтение', () => {
  writeFileSync(join(root, 'tasks/LT-002-duplicate.md'), readFileSync(join(root, 'tasks/LT-002-sample.md')))
  expect(list).toThrow()
})
test('переход через ссылку запрещён', () => {
  symlinkSync(join(root, 'tasks'), join(root, 'tasks/done/2026-11'), process.platform === 'win32' ? 'junction' : 'dir')
  expect(list).toThrow()
})
test('нет частичной выдачи при превышении лимита файла', () => {
  writeFileSync(join(root, 'tasks/LT-002-sample.md'), 'x'.repeat(300000))
  expect(list).toThrow()
})
test('GitHub получает только фиксированный запрос, ошибка не выдается за свежий SHA', async () => {
  const sha = 'a'.repeat(40)
  expect(
    await remoteHead(async (url, init) => {
      expect(new URL(url).host).toBe('api.github.com')
      expect(init.redirect).toBe('error')
      expect(JSON.stringify(init)).not.toContain('Authorization')
      return new Response(sha)
    }),
  ).toBe(sha)
  await expect(remoteHead(async () => new Response('SECRET'))).rejects.toThrow()
  await expect(remoteHead(async () => new Response(sha, { status: 403 }))).rejects.toThrow()
})
test('почта читает только фиксированный ресурс и два метода без тел, тем и чужих путей', async () => {
  const calls = []
  const client = {
    async callTool({ name, arguments: args }) {
      expect(args.agent_name).toBe('repo-dev')
      expect(args.project_key).toBe('c-web-letar')
      calls.push(name)
      return {
        structuredContent: name === 'whois'
          ? { name: 'repo-dev', last_active_ts: '2026-12-31T01:11:00Z', task_description: 'SECRET' }
          : {
            project: 'C:/web/letar',
            read_only: true,
            output_truncated: false,
            own_active: [{ id: 12, path_pattern: 'SECRET', exclusive: true, expires_ts: '2026-12-31T02:00:00Z' }],
            conflicts: [{ name: 'SECRET' }],
          },
      }
    },
    async readResource({ uri }) {
      expect(uri).toBe('resource://inbox/repo-dev?project=c-web-letar&limit=10&include_bodies=false')
      return {
        contents: [{
          text: JSON.stringify({
            project: 'C:/web/letar',
            agent: 'repo-dev',
            messages: [{
              id: 5,
              importance: 'normal',
              ack_required: true,
              subject: 'SECRET',
              body_md: 'SECRET',
              created_ts: '2026-12-31T01:11:00Z',
            }],
          }),
        }],
      }
    },
  }
  const result = await readMail(client)
  expect(result.inbox[0].id).toBe(5)
  expect(result.reservations[0].id).toBe(12)
  expect(JSON.stringify(result)).not.toContain('SECRET')
  expect(calls.sort()).toEqual(['check_file_reservation_conflicts', 'whois'])
  client.readResource = async () => ({ contents: [{ text: '{"project":"other","agent":"repo-dev","messages":[]}' }] })
  await expect(readMail(client)).rejects.toThrow()
})

test('лимит ответа и фильтр не меняют счётчики', async () => {
  for (let i = 10; i < 26; i++) { card('LT-0' + i, 'ready') }
  const queue = await dispatch(['queue', 'letar', 'available'], { snapshot: list })
  expect(queue.items.length).toBe(12)
  expect(queue.more).toBe(5)
  expect(queue.counts.waiting).toBe(2)
  expect(queue.items[0].id).toBe('LT-002')
})
test('наружу не попадает ошибочный аргумент CLI', async () => {
  const child = Bun.spawn([
    process.execPath,
    '--no-install',
    '--no-env-file',
    join(import.meta.dir, 'letar-dispatcher.mjs'),
    'mail',
    'SECRET',
  ], { stdout: 'pipe', stderr: 'pipe' })
  expect(await child.exited).toBe(1)
  expect(await new Response(child.stdout).text()).not.toContain('SECRET')
  expect(await new Response(child.stderr).text()).toBe('')
})
test('слишком длинный ответ и неожиданный SHA отклоняются', async () => {
  await expect(remoteHead(async () => new Response('a'.repeat(65)))).rejects.toThrow()
  await expect(remoteHead(async () => new Response('Z'.repeat(40)))).rejects.toThrow()
})
