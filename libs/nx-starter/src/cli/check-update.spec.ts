import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { checkUpdate } from './check-update.js'

let root: string
const day = 86_400_000

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'letar-reminder-'))
  mkdirSync(join(root, '.letar'))
  writeFileSync(join(root, '.letar/starter.json'), JSON.stringify({ starterVersion: '0.5.9' }))
})

afterEach(() => rmSync(root, { recursive: true, force: true }))

it('предлагает новую версию раз в неделю в этом workspace', async () => {
  const lookup = vi.fn(async () => '0.5.10')
  expect(await checkUpdate(root, lookup, day)).toContain('0.5.9 → 0.5.10')
  expect(await checkUpdate(root, lookup, 7 * day)).toBeUndefined()
  expect(await checkUpdate(root, lookup, 8 * day)).toBeTruthy()
  expect(lookup).toHaveBeenCalledTimes(2)
})

it.each(['0.5.9', '0.4.20', '0.6.0; command', undefined])('пропускает %s', async (value) => {
  expect(await checkUpdate(root, async () => value, day)).toBeUndefined()
})

it('после ошибки сети молчит и повторяет попытку через сутки', async () => {
  const lookup = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue('1.0.0')
  expect(await checkUpdate(root, lookup, day)).toBeUndefined()
  expect(await checkUpdate(root, lookup, day + 1)).toBeUndefined()
  expect(await checkUpdate(root, lookup, 2 * day)).toBeTruthy()
  expect(lookup).toHaveBeenCalledTimes(2)
})

it('возобновляет проверки после финализации даже с сохранённым планом Nx', async () => {
  writeFileSync(join(root, 'migrations.json'), '{}')
  const plugin = join(root, 'node_modules/@letar/nx')
  mkdirSync(plugin, { recursive: true })
  writeFileSync(join(plugin, 'package.json'), JSON.stringify({ version: '0.5.10' }))
  const lookup = vi.fn(async () => '1.0.0')
  expect(await checkUpdate(root, lookup, day)).toBeUndefined()
  expect(lookup).not.toHaveBeenCalled()
  writeFileSync(join(root, '.letar/starter.json'), JSON.stringify({ starterVersion: '0.5.10' }))
  expect(await checkUpdate(root, lookup, day)).toContain('0.5.10 → 1.0.0')
})
