import ts from 'typescript'
import { describe, expect, it, vi } from 'vitest'
import fixture from './fixture.test-data.json'
import { extractFacts } from './symbols.js'

describe('синтаксический анализ публичных исходников', () => {
  it('различает импорт, JSX, динамический импорт и затенение имени', () => {
    const path = 'apps/panel/src/view.tsx'
    const facts = extractFacts({ path, body: fixture.files[path] })
    expect(facts.incomplete).toBe(false)
    expect(facts.definitions).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: 'Panel', line: 3, kind: 'function' }),
      expect.objectContaining({ name: 'load', line: 11, kind: 'arrow' }),
    ]))
    expect(facts.modules).toEqual(expect.arrayContaining([
      expect.objectContaining({ local: 'LocalWidget', imported: 'DemoWidget', specifier: '@letar/demo', line: 1 }),
      expect.objectContaining({ local: 'WidgetProps', typeOnly: true, line: 2 }),
    ]))
    expect(facts.references).toEqual([
      expect.objectContaining({ name: 'LocalWidget', line: 4, kind: 'jsx', context: 'Panel' }),
    ])
    expect(facts.unknown).toContainEqual(expect.objectContaining({ reason: 'dynamic', line: 11 }))
    expect(JSON.stringify(facts)).not.toContain('LocalWidget()')
  })

  it('извлекает методы и экспортные имена, не читая файловую систему и сеть', () => {
    const readFile = vi.spyOn(ts.sys!, 'readFile')
    const fileExists = vi.spyOn(ts.sys!, 'fileExists')
    const fetch = vi.spyOn(globalThis, 'fetch')
    try {
      const facts = extractFacts({
        path: 'libs/example/src/example.js',
        body: 'export class Example { method() {} }\nexport default () => 42\n',
      })
      expect(facts.definitions).toEqual(expect.arrayContaining([
        expect.objectContaining({ name: 'method', scope: ['Example'], line: 1 }),
        expect.objectContaining({ name: 'default', kind: 'arrow', line: 2 }),
      ]))
      expect(facts.exports.map(({ name }) => name)).toEqual(['Example', 'default'])
      expect(readFile).not.toHaveBeenCalled()
      expect(fileExists).not.toHaveBeenCalled()
      expect(fetch).not.toHaveBeenCalled()
    } finally {
      readFile.mockRestore()
      fileExists.mockRestore()
      fetch.mockRestore()
    }
  })

  it('указывает неполноту без выдачи текста ошибки', () => {
    const facts = extractFacts({ path: 'libs/example/src/broken.ts', body: 'export const broken = (\n' })
    expect(facts.incomplete).toBe(true)
    expect(facts.unknown).toContainEqual(expect.objectContaining({ reason: 'syntax' }))
    expect(JSON.stringify(facts)).not.toContain('export const')
  })
})
