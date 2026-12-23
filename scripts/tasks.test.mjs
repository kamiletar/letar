// Тесты scripts/tasks.mjs. Запуск: bun test scripts/tasks.test.mjs
// CLI вызывается с --root <tmp>; сам скрипт не копируется — иначе не найдётся пакет `yaml`.

import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { appendToSection, emptyBody, matchesFrozen, parseTask, sectionText, slugify } from './tasks.mjs'

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'tasks.mjs')

let tmp
beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), 'tasks-test-'))
})
afterEach(() => {
  rmSync(tmp, { recursive: true, force: true })
})

function cli(args, { cwd = tmp, env = {}, root = true } = {}) {
  const full = root ? [...args, '--root', tmp] : args
  const r = spawnSync('bun', [SCRIPT, ...full], { cwd, encoding: 'utf8', env: { ...process.env, ...env } })
  return { code: r.status, out: r.stdout, err: r.stderr }
}

function project(dir, name, prefix, frozen = []) {
  mkdirSync(join(dir, 'tasks'), { recursive: true })
  writeFileSync(join(dir, 'tasks', 'tasks.json'), JSON.stringify({ project: name, prefix, frozen }))
}

function taskFile(dir, relPath, meta, body = '\n## Что и зачем\n\nтекст\n\n## Итог\n') {
  const m = {
    id: 'LT-001',
    title: 'Тест',
    status: 'ready',
    size: 'S',
    area: 'x',
    priority: 3,
    blocked_by: [],
    owner: '',
    stage: '',
    source: '',
    created: '2026-10-01',
    updated: '2026-10-01',
    ...meta,
  }
  const yaml = Object.entries(m).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')
  const abs = join(dir, 'tasks', relPath)
  mkdirSync(dirname(abs), { recursive: true })
  writeFileSync(abs, `---\n${yaml}\n---\n${body}`)
  return abs
}

test('export-studio экспортирует только поля переноса и сохраняет ключ закрытой задачи', () => {
  project(tmp, 'letar', 'LT')
  const active = taskFile(tmp, 'LT-001-private-path.md', {
    owner: 'закрытый владелец',
    source: 'закрытый источник',
    title: 'Проверить сборку',
  }, '\n## Журнал\nЗакрытый журнал\n')
  const first = cli(['export-studio', 'letar'])
  expect(first.code).toBe(0)
  expect(JSON.parse(first.out)).toEqual([
    { id: 'LT-001', project: 'letar', title: 'Проверить сборку', status: 'ready', date: '2026-10-01' },
  ])
  expect(first.out).not.toContain('закрытый')
  expect(first.out).not.toContain('private-path')
  rmSync(active)
  taskFile(tmp, 'done/2026-10/LT-001-private-path.md', { status: 'done', title: 'Проверить сборку' })
  expect(JSON.parse(cli(['export-studio', 'letar']).out)).toEqual([
    { ...JSON.parse(first.out)[0], status: 'done' },
  ])
})

test('check сверяет только собственные номера в текущем фокусе и отличает ожидание владельца', () => {
  project(tmp, 'letar', 'LT')
  taskFile(tmp, 'done/2026-10/LT-001-old.md', { status: 'done' }, '\n## Итог\nГотово\n')
  taskFile(tmp, 'LT-002-wait.md', { id: 'LT-002', status: 'blocked', blocked_by: ['kami: решение'] })
  writeFileSync(
    join(tmp, 'tasks', 'README.md'),
    '## Текущий фокус\n**LT-001**, LT-002, LT-003, AB-011\n## История\nLT-004\n',
  )
  expect(cli(['check']).err).not.toContain('текущий фокус')
  expect(cli(['check', '--staged', '--focus']).code).toBe(1)
  const { code, err } = cli(['check', '--focus'])
  expect(code).toBe(0)
  expect(err).toContain('LT-001 закрыта')
  expect(err).toContain('LT-002 ждёт владельца')
  expect(err).toContain('LT-003 не найдена')
  expect(err).not.toContain('LT-004')
  expect(err).not.toContain('AB-011')
})

describe('чистые функции', () => {
  test('slugify: кириллица и кавычки', () => {
    expect(slugify('Пометка «без НДС» на витрине')).toBe('pometka-bez-nds-na-vitrine')
    expect(slugify('!!!')).toBe('task')
    expect(slugify('а'.repeat(100)).length).toBeLessThanOrEqual(40)
  })
  test('parseTask: тело сохраняется как есть', () => {
    const r = parseTask('---\nid: LT-001\n---\n\n## Итог\n\nтекст\n')
    expect(r.meta.id).toBe('LT-001')
    expect(r.body).toBe('\n## Итог\n\nтекст\n')
    expect(parseTask('нет шапки').error).toBeTruthy()
  })
  test('appendToSection: дописывает только в свой раздел', () => {
    const body = `\n${emptyBody()}`
    const out = appendToSection(body, 'Журнал', '- запись')
    expect(sectionText(out, 'Журнал')).toBe('- запись')
    expect(sectionText(out, 'Итог')).toBe('')
    expect(sectionText(out, 'План')).toBe('')
  })
  test('matchesFrozen: * не пересекает /', () => {
    expect(matchesFrozen('docs/plans/PLAN-INFRA-1.md', 'docs/plans/PLAN-INFRA*.md')).toBe(true)
    expect(matchesFrozen('docs/plans/sub/PLAN-INFRA-1.md', 'docs/plans/PLAN-INFRA*.md')).toBe(false)
    expect(matchesFrozen('PLAN.md', 'PLAN.md')).toBe(true)
  })
})

describe('команды', () => {
  test('new: номер учитывает done/, шапка и slug', () => {
    project(tmp, 'letar', 'LT')
    taskFile(
      tmp,
      'done/2026-09/LT-007-old.md',
      { id: 'LT-007', status: 'done', closed: '2026-09-30' },
      '\n## Итог\n\nготово\n',
    )
    const r = cli(['new', 'letar', 'Пометка «без НДС»', '--size', 'S', '--status', 'ready'])
    expect(r.code).toBe(0)
    expect(r.out).toContain('LT-008')
    const file = readdirSync(join(tmp, 'tasks')).find((f) => f.startsWith('LT-008-'))
    expect(file).toBe('LT-008-pometka-bez-nds.md')
    const text = readFileSync(join(tmp, 'tasks', file), 'utf8')
    expect(text).toContain('id: LT-008')
    expect(text).toContain('## Журнал')
  })

  test('start без --owner — ошибка', () => {
    project(tmp, 'letar', 'LT')
    taskFile(tmp, 'LT-001-a.md', {})
    expect(cli(['start', 'LT-001']).code).toBe(1)
    const ok = cli(['start', 'LT-001', '--owner', 'repo-dev'])
    expect(ok.code).toBe(0)
    expect(readFileSync(join(tmp, 'tasks', 'LT-001-a.md'), 'utf8')).toContain('status: doing')
  })

  test('note дописывает в «Журнал» и не трогает остальное тело', () => {
    project(tmp, 'letar', 'LT')
    const abs = taskFile(tmp, 'LT-001-a.md', {}, '\n## Что и зачем\n\nописание\n\n## Журнал\n\n## Итог\n')
    expect(cli(['note', 'LT-001', 'сделал шаг']).code).toBe(0)
    const body = parseTask(readFileSync(abs, 'utf8')).body
    expect(sectionText(body, 'Журнал')).toMatch(/^- \d{4}-\d{2}-\d{2}: сделал шаг$/)
    expect(sectionText(body, 'Что и зачем')).toBe('описание')
  })

  test('done: без «Итога» — ошибка; с --summary — файл в done/<ГГГГ-ММ>/', () => {
    project(tmp, 'letar', 'LT')
    taskFile(tmp, 'LT-001-a.md', {}, '\n## Итог\n')
    expect(cli(['done', 'LT-001']).code).toBe(1)
    const ok = cli(['done', 'LT-001', '--summary', 'готово'])
    expect(ok.code).toBe(0)
    const month = new Date().toISOString().slice(0, 4)
    const dir = join(tmp, 'tasks', 'done')
    const sub = readdirSync(dir)[0]
    expect(sub.startsWith(month)).toBe(true)
    const text = readFileSync(join(dir, sub, 'LT-001-a.md'), 'utf8')
    expect(text).toContain('status: done')
    expect(text).toContain('closed:')
    expect(existsSync(join(tmp, 'tasks', 'LT-001-a.md'))).toBe(false)
  })

  test('next: блокер скрывает задачу, после done блокера она появляется', () => {
    project(tmp, 'letar', 'LT')
    taskFile(tmp, 'LT-001-a.md', { id: 'LT-001', title: 'Первая' })
    taskFile(tmp, 'LT-002-b.md', { id: 'LT-002', title: 'Вторая', blocked_by: ['LT-001'] })
    let out = cli(['next', 'letar']).out
    expect(out).toContain('Первая')
    expect(out.split('МОЖНО БРАТЬ')[1].split('ЖДУТ')[0]).not.toContain('Вторая')
    expect(cli(['done', 'LT-001', '--summary', 'ок']).code).toBe(0)
    out = cli(['next', 'letar']).out
    expect(out).toContain('Вторая')
  })

  test('проект в apps/x/tasks находится; waiting --on группирует', () => {
    project(join(tmp, 'apps', 'x'), 'x', 'XX')
    taskFile(join(tmp, 'apps', 'x'), 'XX-001-a.md', { id: 'XX-001', status: 'blocked', blocked_by: ['kami: решение'] })
    taskFile(join(tmp, 'apps', 'x'), 'XX-002-b.md', {
      id: 'XX-002',
      status: 'blocked',
      blocked_by: ['upstream: релиз'],
    })
    expect(cli(['projects']).out).toContain('apps/x')
    const w = cli(['waiting', '--on', 'kami']).out
    expect(w).toContain('XX-001')
    expect(w).not.toContain('XX-002')
  })
})

describe('check', () => {
  test('ловит неверный статус, id ≠ имя, закрытую вне done/, дубль id', () => {
    project(tmp, 'letar', 'LT')
    taskFile(tmp, 'LT-001-a.md', { id: 'LT-001', status: 'wat' })
    taskFile(tmp, 'LT-002-b.md', { id: 'LT-009' })
    taskFile(tmp, 'LT-003-c.md', { id: 'LT-003', status: 'done' }, '\n## Итог\n\nок\n')
    taskFile(tmp, 'LT-004-d.md', { id: 'LT-004' })
    taskFile(tmp, 'done/2026-10/LT-004-e.md', { id: 'LT-004', status: 'done' }, '\n## Итог\n\nок\n')
    const r = cli(['check'])
    expect(r.code).toBe(1)
    expect(r.err).toContain('status «wat»')
    expect(r.err).toContain('не совпадает с именем файла')
    expect(r.err).toContain('должна лежать в tasks/done/')
    expect(r.err).toContain('id LT-004 повторяется')
  })

  test('doing без owner и blocked без blocked_by — ошибки', () => {
    project(tmp, 'letar', 'LT')
    taskFile(tmp, 'LT-001-a.md', { id: 'LT-001', status: 'doing' })
    taskFile(tmp, 'LT-002-b.md', { id: 'LT-002', status: 'blocked' })
    const r = cli(['check'])
    expect(r.err).toContain('doing без owner')
    expect(r.err).toContain('blocked без blocked_by')
  })

  test('README.md в 121 строку — ошибка, в 120 — нет', () => {
    project(tmp, 'letar', 'LT')
    writeFileSync(join(tmp, 'tasks', 'README.md'), 'x\n'.repeat(120))
    expect(cli(['check']).code).toBe(0)
    writeFileSync(join(tmp, 'tasks', 'README.md'), 'x\n'.repeat(121))
    const r = cli(['check'])
    expect(r.code).toBe(1)
    expect(r.err).toContain('121 строк')
  })

  test('два проекта с одним префиксом — ошибка', () => {
    project(tmp, 'letar', 'LT')
    project(join(tmp, 'apps', 'x'), 'x', 'LT')
    const r = cli(['check'])
    expect(r.code).toBe(1)
    expect(r.err).toContain('префикс LT повторяется')
  })
})

describe('check --links', () => {
  test('определяет очередь по текущей папке, а из корня проверяет все очереди', () => {
    project(tmp, 'letar', 'LT')
    const app = join(tmp, 'apps', 'demo')
    const nested = join(app, 'src', 'feature')
    const sibling = join(tmp, 'apps', 'demo-other')
    project(app, 'demo-queue', 'DM')
    mkdirSync(nested, { recursive: true })
    mkdirSync(sibling, { recursive: true })
    writeFileSync(join(tmp, 'tasks', 'README.md'), '[битая](missing-root.md)')
    writeFileSync(join(app, 'tasks', 'README.md'), '[корневая очередь](/tasks/README.md)')

    for (const cwd of [app, nested]) {
      const scoped = cli(['check', '--links'], { cwd })
      expect(scoped.code).toBe(0)
      expect(scoped.out).toContain('проектов: 1')
    }
    expect(cli(['check', '--links']).err).toContain('missing-root.md')
    expect(cli(['check', '--links'], { cwd: sibling }).err).toContain('missing-root.md')
    expect(cli(['check', 'LT', '--links'], { cwd: nested }).err).toContain('missing-root.md')
  })

  test('проверяет только выбранную очередь и разрешает ссылки между проектами', () => {
    project(tmp, 'letar', 'LT')
    const app = join(tmp, 'apps', 'demo')
    project(app, 'demo', 'DM')
    writeFileSync(join(tmp, 'tasks', 'README.md'), '[битая](missing-root.md)')
    writeFileSync(join(app, 'tasks', 'README.md'), '[корневая очередь](/tasks/README.md)')

    const scoped = cli(['check', 'demo', '--links'])
    expect(scoped.code).toBe(0)
    expect(scoped.out).toContain('проектов: 1')
    expect(cli(['check', '--links']).err).toContain('missing-root.md')

    writeFileSync(join(app, 'tasks', 'README.md'), '[битая](/tasks/missing-demo.md)')
    const byPrefix = cli(['check', 'DM', '--links'])
    expect(byPrefix.code).toBe(1)
    expect(byPrefix.err).toContain('missing-demo.md')
    expect(byPrefix.err).not.toContain('missing-root.md')
  })

  test('отклоняет неизвестный проект и выбор проекта в режиме индекса', () => {
    project(tmp, 'letar', 'LT')
    expect(cli(['check', 'unknown', '--links']).err).toContain('проект «unknown» не найден')
    expect(cli(['check', 'letar', '--staged']).err).toContain('несовместим с --staged')
  })

  test('после done находит обе стороны переноса и ничего не исправляет', () => {
    project(tmp, 'letar', 'LT')
    const app = join(tmp, 'apps', 'demo')
    project(app, 'demo', 'DM')
    const readme = join(app, 'tasks', 'README.md')
    const source = '# Demo\n[карточка](../../../tasks/LT-001-a.md#итог)\n'
    writeFileSync(readme, source)
    taskFile(tmp, 'LT-002-b.md', { id: 'LT-002' })
    taskFile(
      tmp,
      'LT-001-a.md',
      {},
      [
        '',
        '## Что и зачем',
        '[сосед](LT-002-b.md)',
        '[живой](/tasks/LT-002-b.md#итог)',
        '~~~md',
        '[пример](missing.md)',
        '~~~',
        '[внешний](https://example.org)',
        '## Итог',
        '',
      ].join('\n'),
    )
    expect(cli(['check', '--links']).code).toBe(0)
    expect(cli(['done', 'LT-001', '--summary', 'готово']).code).toBe(0)
    const archive = join(tmp, 'tasks', 'done')
    const month = readdirSync(archive)[0]
    const file = join(archive, month, 'LT-001-a.md')
    const saved = readFileSync(file, 'utf8')
    const line = saved.split('\n').findIndex((s) => s.startsWith('[сосед]')) + 1
    expect(cli(['check']).code).toBe(0)
    const r = cli(['check', '--links'])
    expect(r.code).toBe(1)
    expect(r.err).toContain('Ошибок: 2')
    expect(r.err).toContain(`tasks/done/${month}/LT-001-a.md:${line} — LT-002-b.md`)
    expect(r.err).toContain('apps/demo/tasks/README.md:2 — ../../../tasks/LT-001-a.md#итог')
    expect(readFileSync(file, 'utf8')).toBe(saved)
    expect(readFileSync(readme, 'utf8')).toBe(source)
  })

  test('не следует через junction даже к существующему файлу', () => {
    project(tmp, 'letar', 'LT')
    symlinkSync(join(tmp, 'tasks'), join(tmp, 'alias'), 'junction')
    writeFileSync(join(tmp, 'tasks', 'README.md'), '[настройки](/alias/tasks.json)')
    const r = cli(['check', '--links'])
    expect(r.code).toBe(1)
    expect(r.err).toContain('переход через символьную ссылку запрещён')
  })

  test('сохраняет номера строк после кода и проверяет каждую цель в строке', () => {
    project(tmp, 'letar', 'LT')
    writeFileSync(join(tmp, 'tasks', 'путь (1).md.txt'), '')
    writeFileSync(
      join(tmp, 'tasks', 'README.md'),
      [
        '```md',
        '[пример](missing.md)',
        '```',
        '`[пример](missing.md)` [здесь](#итог)',
        '[файл](путь%20(1).md.txt) [сайт](//example.org)',
        '[нет](bad.md) [наружу](%2e%2e/%2e%2e/file) [ошибка](tasks.json/file)',
      ].join('\r\n'),
    )
    const r = cli(['check', '--links'])
    expect(r.err).toContain('Ошибок: 3')
    expect(r.err).toContain('tasks/README.md:6 — bad.md')
    expect(r.err).toContain('за пределами репозитория')
    expect(r.err).toContain('путь проходит через файл')
  })

  test('отмечает пропуск подмодуля и запрещает выход за корень и проверку индекса', () => {
    project(tmp, 'letar', 'LT')
    writeFileSync(join(tmp, '.gitmodules'), '[submodule "demo"]\n path = apps/demo\n')
    const readme = join(tmp, 'tasks', 'README.md')
    writeFileSync(readme, '[чужая](/apps/demo/tasks/README.md)\n')
    const r = cli(['check', '--links'])
    expect(r.code).toBe(0)
    expect(r.err).toContain('пропущен подмодуль apps/demo')
    writeFileSync(readme, '[наружу](../../outside.md)\n')
    expect(cli(['check', '--links']).err).toContain('за пределами репозитория')
    expect(cli(['check', '--links', '--staged']).err).toContain('--links')
  })
})

describe('check --staged', () => {
  function sh(args) {
    const r = spawnSync('git', args, { cwd: tmp, encoding: 'utf8' })
    if (r.status !== 0) { throw new Error(r.stderr) }
  }
  function repo() {
    sh(['init', '-q'])
    sh(['config', 'user.email', 't@t'])
    sh(['config', 'user.name', 't'])
    project(tmp, 'letar', 'LT', ['PLAN.md'])
    writeFileSync(join(tmp, 'PLAN.md'), '# План\n')
    sh(['add', '.'])
    sh(['commit', '-q', '-m', 'init'])
  }
  const grow = (n) => {
    writeFileSync(join(tmp, 'PLAN.md'), `# План\n${'строка\n'.repeat(n)}`)
    sh(['add', 'PLAN.md'])
  }
  const staged = (env) => cli(['check', '--staged'], { root: false, env })

  test('рост замороженного файла на 6 строк — код 1, на 5 — код 0', () => {
    repo()
    grow(6)
    const bad = staged()
    expect(bad.code).toBe(1)
    expect(bad.err).toContain('заморожен')
    grow(5)
    expect(staged().code).toBe(0)
  })

  test('GIT_ALLOW_FROZEN_PLAN_GROWTH=1 — код 0 и предупреждение', () => {
    repo()
    grow(10)
    const r = staged({ GIT_ALLOW_FROZEN_PLAN_GROWTH: '1' })
    expect(r.code).toBe(0)
    expect(r.err).toContain('GIT_ALLOW_FROZEN_PLAN_GROWTH')
  })

  test('застейдженная задача с неверным статусом ловится из индекса', () => {
    repo()
    taskFile(tmp, 'LT-001-a.md', { id: 'LT-001', status: 'wat' })
    sh(['add', 'tasks/LT-001-a.md'])
    const r = staged()
    expect(r.code).toBe(1)
    expect(r.err).toContain('status «wat»')
  })
})

test('doctor --all обходит только открытые зависимости и не пишет в очередь', () => {
  project(tmp, 'letar', 'LT')
  writeFileSync(join(tmp, '.gitmodules'), '[submodule "missing"]\n path = apps/missing\n')
  const file = taskFile(tmp, 'LT-001-a.md', { status: 'doing', owner: 'test', blocked_by: ['LT-002', 'LT-003'] })
  taskFile(tmp, 'LT-002-b.md', { id: 'LT-002', blocked_by: ['LT-001', 'XX-404', 'owner: ждём'] })
  taskFile(tmp, 'done/2026-10/LT-003-old.md', {
    id: 'LT-003',
    status: 'done',
    closed: '2026-10-02',
    blocked_by: ['YY-404'],
  })
  const before = readFileSync(file, 'utf8')
  const result = cli(['doctor', '--all', '--today', '2026-10-05'])
  expect(result.code).toBe(0)
  expect(result.out.match(/цикл/g)).toHaveLength(1)
  expect(result.out).toContain('LT-001 → LT-002 → LT-001')
  expect(result.out).toContain('XX-404')
  expect(result.out).not.toContain('YY-404')
  expect(result.out).toContain('owner: ждём')
  expect(result.out).toContain('apps/missing')
  expect(result.out).toContain('4 дн.')
  expect(cli(['doctor', '--all', '--today', '2026-10-04']).out).not.toContain('3 дн.')
  expect(readFileSync(file, 'utf8')).toBe(before)
})
