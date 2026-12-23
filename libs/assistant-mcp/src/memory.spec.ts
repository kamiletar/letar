import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { createArchiveMemory } from './memory.js'
import type { TaskParser } from './task-lookup.js'

let root: string
const archived = 'tasks/done/2026-12'
const now = '2026-12-22'
const query = { query: 'Правило хранения чеков' }
const parser: TaskParser = {
  parseTask: (text) => {
    const header = /^---\n(.*)\n---\n/.exec(text)
    return header ? { meta: JSON.parse(header[1]!), body: text.slice(header[0].length) } : {}
  },
  sectionText: (body, name) => body.split(`## ${name}\n`)[1]?.split(/^## /m)[0]?.trim() ?? '',
}

function content(id: string, status: string, outcome: string, closed = now) {
  return `---\n${JSON.stringify({ id, status, closed, title: 'Правило хранения чеков', area: 'docs' })}\n---\n`
    + `\n## План\n\nПлан: хранить тысячу лет.\n\n## Журнал\n\nMARKER_JOURNAL\n\n## Итог\n\n${outcome}\n`
}

function stage() {
  execFileSync('git', ['add', '-A', '--', 'tasks'], { cwd: root })
}

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), 'letar-memory-'))
  execFileSync('git', ['init', '-q', '--template='], { cwd: root })
  await mkdir(join(root, archived), { recursive: true })
})
afterEach(async () => rm(root, { recursive: true, force: true }))

it('видит перемещение и свежую редакцию под прежним ID, выводит только итог', async () => {
  const active = 'tasks/LT-810-note.md'
  const path = `${archived}/LT-810-note.md`
  await writeFile(join(root, active), content('LT-810', 'ready', 'Черновик.'))
  stage()
  const find = createArchiveMemory(root, parser)
  expect(await find(query)).toMatchObject({ status: 'missing', sources: [] })
  await rename(join(root, active), join(root, path))
  await writeFile(join(root, path), content('LT-810', 'done', 'Чеки храним пять дней.'))
  stage()
  const decision = await find(query)
  expect(decision).toMatchObject({
    status: 'ok',
    data: { decisions: [{ id: 'LT-810', excerpt: 'Чеки храним пять дней.' }] },
    sources: [{ path, from: 14, to: 15 }],
  })
  expect(JSON.stringify(decision)).not.toMatch(/MARKER_JOURNAL|тысячу лет/)
  await writeFile(join(root, path), content('LT-810', 'done', 'Чеки храним два дня.'))
  expect(await find(query)).toMatchObject({
    status: 'ok',
    data: { decisions: [{ excerpt: 'Чеки храним два дня.' }] },
  })
  expect(await find({ ...query, area: 'no-match' })).toMatchObject({ status: 'missing' })
}, 15_000)

it('показывает конфликт и снятую карточку с причиной, игнорирует неотслеживаемый итог', async () => {
  await writeFile(
    join(root, archived, 'LT-810-note.md'),
    content('LT-810', 'done', 'Чеки храним два дня.', '2026-12-20'),
  )
  await writeFile(join(root, archived, 'LT-811-note.md'), content('LT-811', 'done', 'Чеки храним год.', '2026-12-21'))
  await writeFile(
    join(root, archived, 'LT-812-note.md'),
    content('LT-812', 'dropped', 'Переход снят по решению владельца.'),
  )
  stage()
  await writeFile(join(root, archived, 'LT-813-note.md'), content('LT-813', 'done', 'MARKER_PRIVATE'))
  const result = await createArchiveMemory(root, parser)(query)
  expect(result).toMatchObject({
    status: 'review',
    data: {
      conflict: true,
      decisions: expect.arrayContaining([
        expect.objectContaining({ status: 'dropped', droppedReason: 'Переход снят по решению владельца.' }),
      ]),
    },
  })
  expect(JSON.stringify(result)).not.toContain('MARKER_PRIVATE')
}, 15_000)
