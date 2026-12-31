// Тесты check-npm-package-integrity.mjs — `bun test scripts/check-npm-package-integrity.test.mjs`.
// Фикстуры dist собираются во временном каталоге: импорт в комментарии и шаблонной строке не считается,
// настоящий необъявленный — ошибка, workspace:, 'use client', приватные имена, рассинхрон с workflow.

import { afterEach, describe, expect, test } from 'bun:test'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  checkDist,
  checkOptionalPeers,
  checkWorkflowSync,
  extractExternalImports,
  loadRegistry,
  privateNamesFromGitmodules,
} from './check-npm-package-integrity.mjs'

import { parseReleaseTag } from './npm-release-preflight.mjs'

const tempDirs = []

test('адаптеры проходят по своему тегу, после внутренних зависимостей и с отдельным smoke', () => {
  const { packages } = loadRegistry()
  const tags = packages.map((pkg) => pkg.tag)
  const workflow = readFileSync(join(import.meta.dir, '../.github/workflows/publish-npm.yml'), 'utf8')
  const ci = readFileSync(join(import.meta.dir, '../.github/workflows/npm-packages.yml'), 'utf8')
  expect(checkWorkflowSync(workflow, tags)).toEqual([])
  for (const tag of ['forms-vue', 'forms-vue-shadcn', 'forms-angular', 'forms-shadcn']) {
    const index = tags.indexOf(tag)
    expect(index).toBeGreaterThan(-1)
    const pkg = packages[index]
    const manifest = JSON.parse(readFileSync(join(import.meta.dir, '..', pkg.dir, 'package.publish.json'), 'utf8'))
    expect(manifest.name).toBe(pkg.name)
    expect(manifest.publishConfig).toMatchObject({ access: 'public', tag: 'next' })
    for (const dep of Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies })) {
      if (dep.startsWith('@letar/')) {
        expect(packages.slice(0, index).some((entry) => entry.name === dep)).toBe(true)
      }
    }
    expect(parseReleaseTag(tag + '-v1.2.3')).toEqual({ tag, version: '1.2.3' })
    expect(ci.split("'" + pkg.dir + "/**'")).toHaveLength(3)
    expect(readFileSync(join(import.meta.dir, 'npm-smoke/adapters', tag + '.ts'), 'utf8')).toContain(pkg.name)
  }
})

afterEach(() => {
  for (const dir of tempDirs.splice(0)) { rmSync(dir, { recursive: true, force: true }) }
})

/** Создаёт dist с минимальным корректным пакетом; `files` дополняют и перекрывают базовые. */
function makeDist({ pkg = {}, files = {} } = {}) {
  const dist = mkdtempSync(join(tmpdir(), 'npm-integrity-test-'))
  tempDirs.push(dist)
  const manifest = {
    name: '@letar/demo',
    version: '1.0.0',
    type: 'module',
    exports: { '.': { types: './index.d.ts', import: './index.js' }, './package.json': './package.json' },
    peerDependencies: { react: '>=18' },
    publishConfig: { access: 'public', tag: 'next' },
    ...pkg,
  }
  const all = {
    'package.json': JSON.stringify(manifest, null, 2),
    LICENSE: 'MIT',
    'README.md': '# demo',
    'index.js': "import { useState } from 'react'\nexport const a = useState\n",
    'index.d.ts': "export declare const a: typeof import('react').useState\n",
    ...files,
  }
  for (const [rel, content] of Object.entries(all)) {
    const full = join(dist, rel)
    mkdirSync(dirname(full), { recursive: true })
    writeFileSync(full, content)
  }
  return dist
}

const check = (dist, extra = {}) => checkDist({ dist, srcVersion: '1.0.0', privateNames: ['aboi', 'studio'], ...extra })

test('latest разрешён только пакетам, для которых объявлен стабильный канал', () => {
  const dist = makeDist({ pkg: { publishConfig: { access: 'public', tag: 'latest' } } })
  expect(check(dist, { distTag: 'latest' })).toEqual([])
  expect(check(dist)).toContain('publishConfig.tag = latest, ожидается next')
  expect(loadRegistry().packages.filter((pkg) => pkg.distTag === 'latest').map((pkg) => pkg.name)).toEqual([
    '@letar/nx',
    'create-letar',
  ])
})

describe('extractExternalImports', () => {
  test('импорт в JSDoc-комментарии не считается', () => {
    const src = "/**\n * @example\n * import { x } from 'fake-in-jsdoc'\n */\nimport { y } from 'real-one'\n"
    expect([...extractExternalImports(src)]).toEqual(['real-one'])
  })

  test('импорт в строчном комментарии не считается', () => {
    expect(extractExternalImports("// import a from 'nope'\nexport const x = 1\n").size).toBe(0)
  })

  test('импорт внутри многострочной шаблонной строки не считается', () => {
    const src =
      "export const example = `import { z } from 'zod/v4'\nimport { Form } from '@letar/forms'\n`\nimport q from 'real'\n"
    expect([...extractExternalImports(src)]).toEqual(['real'])
  })

  test('динамический import() и реэкспорт считаются, встроенные модули Node и относительные пути — нет', () => {
    const src = [
      "export { a } from '@scope/pkg/sub'",
      "const m = await import('lazy-dep')",
      "import fs from 'node:fs'",
      "import path from 'path'",
      "import local from './local.js'",
      "import type { T } from 'types-only'",
    ].join('\n')
    expect([...extractExternalImports(src)].sort()).toEqual(['@scope/pkg', 'lazy-dep', 'types-only'])
  })

  test('import в .d.ts: import("m").Type', () => {
    expect([...extractExternalImports("export declare const a: import('react').FC\n")]).toEqual(['react'])
  })

  test('многострочный import { … } from', () => {
    expect([...extractExternalImports("import {\n  a,\n  b,\n} from 'multi'\n")]).toEqual(['multi'])
  })

  test('кавычка внутри регулярного литерала не ломает разбор', () => {
    const src = "const re = /['\"]use client['\"]/\nimport x from 'after-regex'\n"
    expect([...extractExternalImports(src)]).toEqual(['after-regex'])
  })
})

describe('checkDist', () => {
  test('корректный пакет без ошибок', () => {
    expect(check(makeDist())).toEqual([])
  })

  test('настоящий необъявленный импорт — ошибка', () => {
    const dist = makeDist({ files: { 'index.js': "import x from 'undeclared-pkg'\nexport const a = x\n" } })
    const errors = check(dist)
    expect(errors.some((e) => e.includes('необъявленный импорт undeclared-pkg'))).toBe(true)
  })

  test('импорт в комментарии и шаблонной строке — не ошибка', () => {
    const dist = makeDist({
      files: {
        'index.d.ts': "/**\n * import { a } from 'only-in-jsdoc'\n */\nexport declare const a: number\n",
        'index.js':
          "import { useState } from 'react'\nexport const t = `import q from 'only-in-template'`\nexport { useState }\n",
      },
    })
    expect(check(dist)).toEqual([])
  })

  test('workspace: в манифесте', () => {
    const dist = makeDist({ pkg: { dependencies: { '@letar/forms-core': 'workspace:^' } } })
    const errors = check(dist)
    expect(errors.some((e) => e.includes('workspace:'))).toBe(true)
  })

  test('не тот publishConfig.tag, нет LICENSE, чужая версия', () => {
    const dist = makeDist({ pkg: { publishConfig: { access: 'public', tag: 'beta' }, version: '9.9.9' } })
    rmSync(join(dist, 'LICENSE'))
    const errors = check(dist)
    expect(errors.some((e) => e.includes('ожидается next'))).toBe(true)
    expect(errors.some((e) => e.includes('нет LICENSE'))).toBe(true)
    expect(errors.some((e) => e.includes('9.9.9'))).toBe(true)
  })

  test('exports ссылается на несуществующий файл', () => {
    const dist = makeDist({ pkg: { exports: { '.': { import: './missing.js' } } } })
    expect(check(dist).some((e) => e.includes('./missing.js'))).toBe(true)
  })

  test("клиентский чанк без 'use client' — ошибка, нейтральный entry с директивой — ошибка", () => {
    const dist = makeDist({
      files: {
        'index.js': "'use client'\nimport { useState } from 'react'\nexport { useState }\n",
        'chunk-abc.js': "import { useState } from 'react'\nexport { useState }\n",
        'server.js': "'use client'\nexport const s = 1\n",
      },
    })
    const errors = check(dist, { useClient: { neutral: ['server.js'] } })
    expect(errors.some((e) => e.includes("chunk-abc.js: нет 'use client'"))).toBe(true)
    expect(errors.some((e) => e.includes('server.js: нейтральный entry'))).toBe(true)
  })

  test('все клиентские файлы с директивой, нейтральный без — без ошибок', () => {
    const dist = makeDist({
      files: {
        'index.js': "'use client'\nimport { useState } from 'react'\nexport { useState }\n",
        'server.js': 'export const s = 1\n',
      },
    })
    expect(check(dist, { useClient: { neutral: ['server.js'] } })).toEqual([])
  })

  test('приватное имя в .map — ошибка', () => {
    const dist = makeDist({ files: { 'index.js.map': '{"sourcesContent":["// used by aboi app"]}' } })
    expect(check(dist).some((e) => e.includes('index.js.map') && e.includes('aboi'))).toBe(true)
  })

  test('«Studio» с большой буквы и составные слова — не ошибка', () => {
    const dist = makeDist({ files: { 'README.md': '# Prisma Studio, studio-time, studios' } })
    expect(check(dist)).toEqual([])
  })

  test('обычное слово all и Promise.all не считаются ссылками на приложение', () => {
    const dist = makeDist({
      files: {
        LICENSE: 'The above notice shall be included in all copies.',
        'README.md': 'For all users. See apps/all-tools and @letar/allied.',
        'index.js': 'export const wait = (all) => Promise.all(all)',
        'index.js.map': JSON.stringify({ sourcesContent: ['const media = "all"'] }),
      },
    })
    expect(check(dist, { privateNames: privateNamesFromGitmodules('path = apps/all') })).toEqual([])
  })

  test('явные ссылки на all остаются запрещены, включая пути в картах исходников', () => {
    const dist = makeDist({
      files: {
        'README.md': 'For all users. See apps/all/src',
        'index.js.map': JSON.stringify({ sources: ['..\\apps\\all\\src\\index.ts'] }),
        'index.d.ts': '// @letar/all/helpers',
        'guide.md': 'letar-private-all.git',
        'tests.md': 'apps/all-e2e/tests',
        'other.md': 'all users of studio',
      },
    })
    const errors = check(dist, { privateNames: ['all', 'studio'] })
    for (const name of ['README.md', 'index.js.map', 'index.d.ts', 'guide.md', 'tests.md']) {
      expect(errors).toContain(name + ': имя приватного приложения (all)')
    }
    expect(errors).toContain('other.md: имя приватного приложения (studio)')
  })

  test('имя all в команде проекта или метке отличается от флага --all', () => {
    const dist = makeDist({
      files: {
        'README.md': 'nx run-many -t test --all',
        'task.md': 'bun scripts/tasks.mjs next all',
        'run.md': 'nx run all:build',
        'dev.md': 'nx dev all',
        'meta.json': '{"tags":["scope:all"]}',
      },
    })
    const errors = check(dist, { privateNames: ['all'] })
    expect(errors).toHaveLength(4)
    expect(errors.some((e) => e.includes('README.md'))).toBe(false)
  })

  test('privateNamesAllow снимает совпадение', () => {
    const dist = makeDist({ files: { 'README.md': 'run db:studio' } })
    expect(check(dist).length).toBe(1)
    expect(check(dist, { privateAllow: ['studio'] })).toEqual([])
  })
})

describe('checkOptionalPeers', () => {
  const optionalMeta = { 'heavy-lib': { optional: true } }
  const peers = { react: '>=18', 'heavy-lib': '>=1' }
  const run = (dist) => checkOptionalPeers(dist, JSON.parse(readFileSync(join(dist, 'package.json'), 'utf8')))

  test('optional peer, статически достижимый через чанк из entry, — ошибка', () => {
    const dist = makeDist({
      pkg: { peerDependencies: peers, peerDependenciesMeta: optionalMeta },
      files: {
        'index.js': "import { a } from './chunk-1.js'\nexport { a }\n",
        'chunk-1.js': "import { h } from 'heavy-lib'\nexport const a = h\n",
      },
    })
    const errors = run(dist)
    expect(errors.length).toBe(1)
    expect(errors[0]).toContain('heavy-lib')
    expect(errors[0]).toContain('chunk-1.js')
  })

  test("optional peer в чанке, подгружаемом через import('./lazy.js'), — ошибка: бандлер его разрешит", () => {
    const dist = makeDist({
      pkg: { peerDependencies: peers, peerDependenciesMeta: optionalMeta },
      files: {
        'index.js': "export const load = () => import('./lazy.js')\n",
        'lazy.js': "import { h } from 'heavy-lib'\nexport const a = h\n",
      },
    })
    const errors = run(dist)
    expect(errors.length).toBe(1)
    expect(errors[0]).toContain('lazy.js')
  })

  test("внешний import('heavy-lib') optional peer — тоже ошибка: Turbopack/webpack разрешают его при сборке", () => {
    const dist = makeDist({
      pkg: { peerDependencies: peers, peerDependenciesMeta: optionalMeta },
      files: { 'index.js': "export const load = () => import('heavy-lib')\n" },
    })
    expect(run(dist).length).toBe(1)
  })

  test('optional peer, который entry не импортирует вовсе, — не ошибка', () => {
    const dist = makeDist({ pkg: { peerDependencies: peers, peerDependenciesMeta: optionalMeta } })
    expect(run(dist)).toEqual([])
  })

  test('optional peer только в отдельном subpath-entry — не ошибка', () => {
    const dist = makeDist({
      pkg: {
        peerDependencies: peers,
        peerDependenciesMeta: optionalMeta,
        exports: { '.': { import: './index.js' }, './heavy': { import: './heavy.js' } },
      },
      files: {
        'index.js': 'export const a = 1\n',
        'heavy.js': "import { h } from 'heavy-lib'\nexport const b = h\n",
      },
    })
    expect(run(dist)).toEqual([])
  })

  test('optional peer в чанке, общем для корневого и subpath-entry, — ошибка', () => {
    const dist = makeDist({
      pkg: {
        peerDependencies: peers,
        peerDependenciesMeta: optionalMeta,
        exports: { '.': { import: './index.js' }, './heavy': { import: './heavy.js' } },
      },
      files: {
        'index.js': "export { a } from './shared.js'\n",
        'heavy.js': "export { a } from './shared.js'\n",
        'shared.js': "import { h } from 'heavy-lib'\nexport const a = h\n",
      },
    })
    expect(run(dist).length).toBe(1)
  })

  describe('optionalPeerEntries: «ядро» не тянет optional peer (forms 3.0)', () => {
    const exportsMap = {
      '.': { import: './index.js' },
      './fields/text': { import: './fields/text.js' },
      './rich-text': { import: './rich-text.js' },
      './offline': { import: './offline.js' },
      './package.json': './package.json',
    }
    const manifest = { peerDependencies: peers, peerDependenciesMeta: optionalMeta, exports: exportsMap }
    const runWith = (dist, optionalPeerEntries) =>
      checkOptionalPeers(dist, JSON.parse(readFileSync(join(dist, 'package.json'), 'utf8')), { optionalPeerEntries })

    test('разрешённые subpath-ы (rich-text, offline) могут тянуть optional peer', () => {
      const dist = makeDist({
        pkg: manifest,
        files: {
          'index.js': 'export const a = 1\n',
          'fields/text.js': 'export const t = 1\n',
          'rich-text.js': "import { h } from 'heavy-lib'\nexport const b = h\n",
          'offline.js': "import { h } from 'heavy-lib'\nexport const c = h\n",
        },
      })
      expect(runWith(dist, ['./rich-text', './offline'])).toEqual([])
    })

    test('другой subpath (fields/text), не входящий в список, тянет optional peer — ошибка', () => {
      const dist = makeDist({
        pkg: manifest,
        files: {
          'index.js': 'export const a = 1\n',
          'fields/text.js': "import { h } from 'heavy-lib'\nexport const t = h\n",
          'rich-text.js': "import { h } from 'heavy-lib'\nexport const b = h\n",
          'offline.js': 'export const c = 1\n',
        },
      })
      const errors = runWith(dist, ['./rich-text', './offline'])
      expect(errors.length).toBe(1)
      expect(errors[0]).toContain('fields/text.js')
    })

    test('чанк, общий для ядра и разрешённого subpath, — ошибка', () => {
      const dist = makeDist({
        pkg: manifest,
        files: {
          'index.js': "export { a } from './shared.js'\n",
          'fields/text.js': 'export const t = 1\n',
          'rich-text.js': "export { a } from './shared.js'\n",
          'offline.js': 'export const c = 1\n',
          'shared.js': "import { h } from 'heavy-lib'\nexport const a = h\n",
        },
      })
      expect(runWith(dist, ['./rich-text', './offline']).length).toBe(1)
    })

    test('без списка subpath-ы не проверяются (прежнее поведение)', () => {
      const dist = makeDist({
        pkg: manifest,
        files: {
          'index.js': 'export const a = 1\n',
          'fields/text.js': "import { h } from 'heavy-lib'\nexport const t = h\n",
          'rich-text.js': 'export const b = 1\n',
          'offline.js': 'export const c = 1\n',
        },
      })
      expect(runWith(dist, undefined)).toEqual([])
    })
  })

  test('обычный (не optional) peer со статическим импортом — не ошибка', () => {
    const dist = makeDist({
      pkg: { peerDependencies: peers },
      files: { 'index.js': "import { h } from 'heavy-lib'\nexport const a = h\n" },
    })
    expect(run(dist)).toEqual([])
  })
})

describe('checkWorkflowSync', () => {
  const workflow = (tags, options = tags) => `
on:
  push:
    tags:
${tags.map((t) => `      - '${t}-v*.*.*'`).join('\n')}
  workflow_dispatch:
    inputs:
      project:
        type: choice
        options:
${options.map((t) => `          - '${t}'`).join('\n')}
jobs: {}
`

  test('списки совпадают', () => {
    expect(checkWorkflowSync(workflow(['forms', 'forms-core']), ['forms', 'forms-core'])).toEqual([])
  })

  test('в workflow не хватает пакета', () => {
    const errors = checkWorkflowSync(workflow(['forms']), ['forms', 'forms-core'])
    expect(errors.length).toBe(2)
    expect(errors.every((e) => e.includes('forms-core'))).toBe(true)
  })

  test('в workflow лишний триггер и лишний вариант', () => {
    const errors = checkWorkflowSync(workflow(['forms', 'old-pkg'], ['forms', 'other']), ['forms'])
    expect(errors.some((e) => e.includes("триггер 'old-pkg-v*.*.*'"))).toBe(true)
    expect(errors.some((e) => e.includes("вариант 'other'"))).toBe(true)
  })
})

describe('privateNamesFromGitmodules', () => {
  test('последний сегмент пути, без -e2e и .claude/private', () => {
    const text = [
      '[submodule "a"]',
      '\tpath = apps/aboi',
      '[submodule "b"]',
      '\tpath = apps/aboi-e2e',
      '[submodule "c"]',
      '\tpath = .claude/private',
      '[submodule "d"]',
      '\tpath = libs/driving-school-db',
    ].join('\n')
    expect(privateNamesFromGitmodules(text).sort()).toEqual(['aboi', 'driving-school-db'])
  })
})
