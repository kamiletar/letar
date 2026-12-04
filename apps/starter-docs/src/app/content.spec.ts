import { expect, test } from 'vitest'

import { createApp, createGames, docs, firstTask, runCommand, setupGames, starterVersion } from './_content'

test.each([createApp, createGames])('команда создания использует оба локальных архива одной версии', (command) => {
  const versions = [...command.matchAll(/\/(?:create-letar|letar-nx)-(\d+\.\d+\.\d+)\.tgz/g)]
  expect(versions).toHaveLength(2)
  expect(versions.map((match) => match[1])).toEqual([starterVersion, starterVersion])
  expect(command).toMatch(
    /^bun x --package "\$PWD\/create-letar-.+" create-letar .+ --plugin-tarball "\.\/letar-nx-.+"$/,
  )
  expect(command).not.toContain('\n')
})

test('первая задача относится к чистому приложению и задаёт проверяемый результат', () => {
  expect(createApp).toContain('create-letar my-app')
  expect(createApp).not.toContain('--example')
  expect(firstTask).toMatch(
    /AGENTS\.md[\s\S]*apps\/web\/src\/app\/page\.tsx[\s\S]*bun run check[\s\S]*Git SHA[\s\S]*diff/,
  )
  expect(firstTask).toContain('bun run dev --port=3001')
})

test('игровой профиль выбирается явно и готовит БД перед запуском', () => {
  expect(createGames).toContain('my-games --example games')
  expect(setupGames.split('\n')).toEqual(['bun run setup:games', runCommand])
})

test('адреса руководств уникальны', () => {
  expect(new Set(docs.map((doc) => doc.slug)).size).toBe(docs.length)
})
