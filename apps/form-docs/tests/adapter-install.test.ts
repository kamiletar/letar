import { describe, expect, test } from 'bun:test'
import { ADAPTER_INSTALL, getAdapterInstall } from '../src/lib/adapter-install'

const cases = [
  ['react-chakra', 'forms'],
  ['react-shadcn', 'forms-shadcn'],
  ['react-headless', 'forms-react'],
  ['vue-headless', 'forms-vue'],
  ['vue-shadcn', 'forms-vue-shadcn'],
  ['angular', 'forms-angular'],
] as const

describe('команды из README адаптеров', () => {
  test.each(cases)('%s соответствует %s', async (key, folder) => {
    const readme = await Bun.file(new URL(`../../../libs/${folder}/README.md`, import.meta.url)).text()
    const readmeArgs = readme.match(/^npm (?:install|i) (.+)$/m)?.[1]?.trim()
    expect(ADAPTER_INSTALL[key].installArgs.join(' ')).toBe(readmeArgs)
    expect(ADAPTER_INSTALL[key].packageName).toBe(`@letar/${folder}`)
    expect(ADAPTER_INSTALL[key].npmUrl).toBe(`https://www.npmjs.com/package/@letar/${folder}`)
  })

  test('соблюдает границы фреймворков и скинов', () => {
    expect(ADAPTER_INSTALL['vue-shadcn'].installArgs).toContain('"@lucide/vue@^1.91.0"')
    for (const key of ['vue-headless', 'vue-shadcn', 'angular'] as const) {
      expect(ADAPTER_INSTALL[key].installArgs.join(' ')).not.toMatch(/react/i)
    }
    for (const key of ['react-headless', 'vue-headless'] as const) {
      expect(ADAPTER_INSTALL[key].installArgs.join(' ')).not.toMatch(/chakra/i)
    }
  })

  test.each(['missing', 'constructor', '__proto__', null, undefined])('разрешает %s в React + Chakra', (key) => {
    expect(getAdapterInstall(key)).toBe(ADAPTER_INSTALL['react-chakra'])
  })
})
