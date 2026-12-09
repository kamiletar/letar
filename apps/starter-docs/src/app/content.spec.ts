import { expect, test } from 'vitest'

import { createApp, createGames, docs, firstTask, runCommand, setupGames } from './_content'

test('первая задача относится к чистому приложению и задаёт проверяемый результат', () => {
  expect(createApp).toBe('npx create-letar@next my-app')
  expect(firstTask).toMatch(
    /AGENTS\.md[\s\S]*apps\/web\/src\/app\/page\.tsx[\s\S]*bun run check[\s\S]*Git SHA[\s\S]*diff/,
  )
  expect(firstTask).toContain('bun run dev --port=3001')
})

test('игровой профиль выбирается явно и готовит БД перед запуском', () => {
  expect(createGames).toBe('npx create-letar@next my-games --example games')
  expect(setupGames.split('\n')).toEqual(['bun run setup:games', runCommand])
})

test('адреса руководств уникальны', () => {
  expect(new Set(docs.map((doc) => doc.slug)).size).toBe(docs.length)
})
