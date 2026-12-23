import { expect, test } from 'bun:test'
import { existsSync, mkdirSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { fixture } from './check-skill-fixture.mjs'

const sample = { id: 1, prompt: 'Проверь', expected_output: 'Проверено' }

test('отклоняет некорректные вложенные параметры проверок', () =>
  suite(({ save, check }) => {
    for (
      const invalid of [
        { run: { args: [false] } },
        { run: { args: ['test'], repeat: 0 } },
        { run: { args: ['test'], expected_passed: { demo: -1 } } },
        { verification: { command: [null] } },
      ]
    ) {
      save({ skill_name: 'demo', evals: [{ ...sample, ...invalid }] })
      expect(check()[0]).toBe(1)
    }
  }))

function suite(run) {
  fixture(({ root, dir, put, scan }) => {
    put('.agents/skills/demo/SKILL.md', '# Пример')
    mkdirSync(join(dir, 'evals'))
    const save = (data) =>
      put('.agents/skills/demo/evals/evals.json', typeof data === 'string' ? data : JSON.stringify(data))
    run({ root, dir, put, save, check: () => scan('evals') })
  })
}

test('различает отсутствие набора, ошибку JSON и неполную структуру', () =>
  suite(({ save, check }) => {
    expect(check()[0]).toBe(0)
    for (const data of ['{', null, [], { skill_name: 'demo', evals: [] }, { skill_name: 'wrong', evals: [sample] }]) {
      save(data)
      expect(check()[0]).toBe(1)
    }
  }))

test('сообщает сразу обо всех полях и повторе id внутри набора', () =>
  suite(({ save, check }) => {
    save({
      skill_name: 'demo',
      evals: [sample, {
        ...sample,
        prompt: ' ',
        expected_output: false,
        files: [1],
        expectations: [null],
        verification: 0,
        fixture: true,
        run: [],
      }, { id: '2' }],
    })
    const [code, out] = check()
    expect(code).toBe(1)
    for (
      const field of [
        'повтор',
        'prompt',
        'expected_output',
        'files',
        'expectations',
        'verification',
        'fixture',
        'run',
        'evals[2].id',
      ]
    ) {
      expect(out).toContain(field)
    }
  }))

test('не исполняет команды и проверяет входные файлы, включая динамические сегменты Next', () =>
  suite(({ save, check, put, root }) => {
    save({
      skill_name: 'demo',
      evals: [{
        ...sample,
        fixture: { status: 200 },
        files: ['scripts/[id].ts'],
        verification: { command: ['bun', 'scripts/[id].ts'] },
      }],
    })
    expect(check()[0]).toBe(1)
    put('scripts/[id].ts', 'await Bun.write("sentinel", "error")')
    expect(check()[0]).toBe(0)
    expect(existsSync(join(root, 'sentinel'))).toBe(false)
  }))

test('показывает пропуск неинициализированного подмодуля, затем требует файл', () =>
  suite(({ save, check, put, root }) => {
    put('.gitmodules', '[submodule "private"]\n path = private\n')
    save({ skill_name: 'demo', evals: [{ ...sample, files: ['private/doc.md'] }] })
    const [code, out] = check()
    expect(code).toBe(0)
    expect(out).toContain('private/doc.md')
    mkdirSync(join(root, 'private'))
    put('private/.git', 'gitdir: test')
    expect(check()[0]).toBe(1)
  }))

test('не принимает каталог, выход за корень и ссылки', () =>
  suite(({ save, check, root, put }) => {
    put('scripts/file.md', 'Данные')
    symlinkSync(join(root, 'scripts'), join(root, 'linked'), 'junction')
    for (const path of ['scripts', '../secret', 'linked/file.md', 'C:\\secret.txt']) {
      save({ skill_name: 'demo', evals: [{ ...sample, files: [path] }] })
      expect(check()[0]).toBe(1)
    }
  }))
