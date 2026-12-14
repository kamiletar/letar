import { expect, test } from 'bun:test'
import { ADAPTER_INSTALL, type AdapterKey } from '../src/lib/adapter-install'
import { buildPrompt } from '../src/lib/build-prompt'

for (const lang of ['ru', 'en'] as const) {
  for (const assistant of ['Codex', 'Claude'] as const) {
    for (const key of Object.keys(ADAPTER_INSTALL) as AdapterKey[]) {
      test([lang, assistant, key].join(' '), () => {
        const prompt = buildPrompt(key, lang, assistant)
        const { packageName, requirements, framework } = ADAPTER_INSTALL[key]
        expect(prompt).toContain(packageName)
        expect(prompt).toContain(assistant)
        expect(prompt).toContain(requirements[lang])
        expect(prompt).toContain('/' + lang + '/docs/quick-start?fw=' + framework + '&variant=' + key)
        expect(prompt).not.toMatch(/password|пароль|@letar\/form-mcp|@example/)
        if (framework !== 'react') { expect(prompt).not.toMatch(/react|chakra/i) }
      })
    }
  }
}
