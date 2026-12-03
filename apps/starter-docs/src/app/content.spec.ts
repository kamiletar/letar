import { expect, test } from 'vitest'

import { createGames, docs, packBash, packPowerShell, runCommand, setupGames, starterVersion } from './_content'

test.each([packPowerShell, packBash])('локальная инструкция использует оба архива одной версии', (packCommands) => {
  const versions = [...packCommands.matchAll(/(?:create-letar|letar-nx)-(\d+\.\d+\.\d+)\.tgz/g)]
  expect(versions).toHaveLength(2)
  expect(versions.map((match) => match[1])).toEqual([starterVersion, starterVersion])
  expect(packCommands).toContain('--plugin-tarball')
  expect(packCommands).toContain('create-letar my-app')
  expect(packCommands).not.toContain('--example')
})

test('игровой профиль выбирается явно и готовит БД перед запуском', () => {
  expect(createGames).toContain('my-games --example games')
  expect(setupGames.split('\n')).toEqual(['bun run setup:games', runCommand])
})

test('адреса руководств уникальны', () => {
  expect(new Set(docs.map((doc) => doc.slug)).size).toBe(docs.length)
})
