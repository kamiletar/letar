import { expect, test } from 'vitest'

import { docs, packBash, packPowerShell, setupCommands } from './_content'

test.each([packPowerShell, packBash])('локальная инструкция использует оба архива одной версии', (packCommands) => {
  const versions = [...packCommands.matchAll(/(?:create-letar|letar-nx)-(\d+\.\d+\.\d+)\.tgz/g)]
  expect(versions).toHaveLength(2)
  expect(versions[0]?.[1]).toBe(versions[1]?.[1])
  expect(packCommands).toContain('--plugin-tarball')
  expect(setupCommands.indexOf('db:migrate')).toBeLessThan(setupCommands.indexOf('db:seed'))
})

test('адреса руководств уникальны', () => {
  expect(new Set(docs.map((doc) => doc.slug)).size).toBe(docs.length)
})
