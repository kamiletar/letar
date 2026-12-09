import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'
import { createEslintConfig } from './eslint'
import { createVitestConfig } from './vitest'

describe('публичные конфиги', () => {
  it('проверяет TypeScript и позволяет расширять правила последним wrapper', async () => {
    const eslint = new ESLint({
      overrideConfigFile: true,
      overrideConfig: createEslintConfig([
        { files: ['**/*.ts'], rules: { '@typescript-eslint/no-unused-vars': 'off' } },
      ]),
    })
    const [result] = await eslint.lintText('const unused: string = "value"\ndebugger\n', { filePath: 'example.ts' })
    expect(result.messages.map((message) => message.ruleId)).toContain('no-debugger')
    expect(result.messages.map((message) => message.ruleId)).not.toContain('@typescript-eslint/no-unused-vars')
  })

  it('игнорирует generated, build и временные каталоги Next', async () => {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: createEslintConfig() })
    for (
      const path of ['apps/game/.next-smoke/server.js', 'libs/domain/dist/index.js', 'apps/game/src/generated/a.ts']
    ) {
      expect(await eslint.isPathIgnored(path), path).toBe(true)
    }
    expect(await eslint.isPathIgnored('apps/game/src/app/page.tsx')).toBe(false)
  })

  it('не включает passWithNoTests и сохраняет расширения Vitest', () => {
    const config = createVitestConfig({ test: { environment: 'jsdom', include: ['custom/*.spec.ts'] } })
    expect(config.test?.environment).toBe('jsdom')
    expect(config.test?.include).toEqual(['custom/*.spec.ts'])
    expect(config.test?.passWithNoTests).not.toBe(true)
    expect(config.test?.exclude).toContain('**/dist/**')
  })

  it('фабрики не разделяют изменяемые массивы между вызовами', () => {
    const first = createVitestConfig()
    first.test?.exclude?.push('custom')
    expect(createVitestConfig().test?.exclude).not.toContain('custom')
    expect(createEslintConfig()).not.toBe(createEslintConfig())
  })
})
