import { connectedClient, expectValidationError, textOf } from '@letar/mcp-test-kit'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createAssistantMcpServer } from './server.js'
import { createTaskLookup } from './task-lookup.js'

describe('точное чтение задачи', () => {
  let root: string
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root })
  const parseTask = (text: string) => {
    const [, header = '', body = ''] = text.split('---\n')
    const meta = Object.fromEntries(header.trim().split('\n').map((line) => line.split(': ')))
    return { meta: { ...meta, blocked_by: meta.blocked_by?.slice(1, -1).split(', ') }, body }
  }
  const sectionText = (body: string, section: string) => body.split(`## ${section}\n`)[1]?.trim() ?? ''

  async function put(path: string, id: string, status: string, body = '') {
    const file = join(root, path)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(
      file,
      `---\nid: ${id}\ntitle: Задача проверки\nstatus: ${status}\nowner: dev\nblocked_by: [LT-001]\n---\n${body}`,
    )
    git('add', '--', path)
  }

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'letar-task-test-'))
    git('init', '-q', '--template=')
  })
  afterEach(async () => rm(root, { recursive: true, force: true }))

  it('не подменяет похожий номер и проверяет ID в шапке', async () => {
    const lookup = createTaskLookup(root, { parseTask, sectionText })
    await put('tasks/LT-120-example.md', 'LT-120', 'ready')
    expect(await lookup('LT-012')).toMatchObject({ status: 'missing', data: { id: 'LT-012' } })
    expect(await lookup('LT-120')).toMatchObject({
      status: 'ok',
      data: { status: 'ready', owner: 'dev', blockedBy: ['LT-001'] },
    })
    await put('tasks/LT-120-example.md', 'LT-122', 'ready')
    expect(await lookup('LT-120')).toMatchObject({ status: 'review', data: { reason: 'header' } })
  })

  it('читает архив после переноса, отмечает снятие, дубликат и неполный перечень', async () => {
    const lookup = createTaskLookup(root, { parseTask, sectionText })
    const active = 'tasks/LT-015-example.md'
    const archive = 'tasks/done/2026-12/LT-015-example.md'
    await put(active, 'LT-015', 'doing')
    const { client, server } = await connectedClient(() => createAssistantMcpServer({ lookupTask: lookup }))
    try {
      const request = () => client.callTool({ name: 'lookup_task', arguments: { id: 'LT-015' } })
      expect(JSON.parse(textOf(await request()))).toMatchObject({
        status: 'ok',
        data: { path: active, status: 'doing' },
      })
      git('rm', '-q', '-f', '--', active)
      await put(archive, 'LT-015', 'dropped', `${'строка\n'.repeat(400)}\n## Итог\n\nСнят после уточнения.\n`)
      expect(JSON.parse(textOf(await request()))).toMatchObject({
        status: 'review',
        data: { path: archive, status: 'dropped', droppedReason: 'Снят после уточнения.' },
      })
      await put(active, 'LT-015', 'ready')
      expect(JSON.parse(textOf(await request()))).toMatchObject({ status: 'review', data: { reason: 'duplicate' } })
      await rm(join(root, archive))
      expect(JSON.parse(textOf(await request()))).toMatchObject({ status: 'review', data: { reason: 'incomplete' } })
      await expectValidationError(client, 'lookup_task', { id: 'LT-15' })
    } finally {
      await client.close()
      await server.close()
    }
  })
})
