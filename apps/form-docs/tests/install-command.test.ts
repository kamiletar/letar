import { describe, expect, test } from 'bun:test'
import { ADAPTER_INSTALL, type AdapterKey } from '../src/lib/adapter-install'
import { formatInstallCommand } from '../src/lib/install-command'

describe('команда для одного менеджера пакетов', () => {
  const stacks = Object.entries(ADAPTER_INSTALL) as [AdapterKey, (typeof ADAPTER_INSTALL)[AdapterKey]][]

  test.each(stacks)('%s сохраняет аргументы для npm, Bun и pnpm', (key, stack) => {
    const args = stack.installArgs.join(' ')
    expect(formatInstallCommand(key, 'npm')).toBe(`npm install ${args}`)
    expect(formatInstallCommand(key, 'bun')).toBe(`bun add ${args}`)
    expect(formatInstallCommand(key, 'pnpm')).toBe(`pnpm add ${args}`)
  })
})
