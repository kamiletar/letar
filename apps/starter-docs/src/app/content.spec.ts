import { readFileSync } from 'node:fs'

import { expect, test } from 'vitest'

import { codexLessons, codexLessonsMarkdownPath, lessonModes, lessonPrompt } from './_codex-lessons'
import { planningMarkdownPath, planningPrompt, planningSteps } from './_codex-planning'
import {
  baseSkills,
  createGames,
  createStableApp,
  docs,
  getNextGuide,
  guideGroups,
  installOptionalSkill,
  optionalSkills,
  quickstartMarkdownPath,
  runCommand,
  setupGames,
  siteOrigin,
  starterVersion,
  updateStarter,
  updateStarterFallback,
} from './_content'
import { codexPrompt, firstPagePath, manualQuickstart, ownHeading, preparePlatforms, toolChecks } from './_quickstart'
import { GET as getLessons } from './docs/codex-lessons.md/route'
import { GET as getPlanning } from './docs/idea-to-roadmap.md/route'
import { GET as getQuickstart } from './docs/quickstart.md/route'
import { GET as getIndex } from './llms.txt/route'

test('быстрый старт использует точную версию стабильного выпуска из npm', () => {
  expect(starterVersion).toBe('0.5.8')
  expect(codexPrompt).not.toMatch(/--doctor|--plugin-tarball|\.tgz/)
  expect(createStableApp).toBe(`npx --yes create-letar@${starterVersion} my-app`)
  expect(manualQuickstart[0].command).toBe(createStableApp)
  expect(codexPrompt).toContain(createStableApp)
  const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8')
  expect(readme).toContain(createStableApp)
})

test('каталог 0.5.8 отделяет навыки пресета от подключаемых', () => {
  const base = baseSkills.flatMap(({ names }) => [...names])
  const optional = optionalSkills.flatMap(({ names }) => [...names])
  expect(base).toHaveLength(17)
  expect(optional).toHaveLength(15)
  expect(new Set([...base, ...optional]).size).toBe(32)
  expect(base).toContain('test-coverage-analyzer')
  expect(optional).toContain('e2e-test-writer')
  expect(installOptionalSkill).toBe('bun run nx g @letar/nx:skills --skill=e2e-test-writer --no-interactive')
})

test('промпт совпадает с заданием в Markdown и доводит до проверяемого превью', async () => {
  const response = getQuickstart()
  expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8')
  const markdown = await response.text()
  for (const { title, description, command } of manualQuickstart) {
    expect(markdown).toContain(`## ${title}\n\n${description}\n\n\`\`\`sh\n${command}\n\`\`\``)
  }
  expect(markdown).toContain(createStableApp)
  expect(markdown).toContain(codexPrompt)
  expect(codexPrompt).toContain(`${siteOrigin}${quickstartMarkdownPath}`)
  expect(codexPrompt).toContain('команду повторного запуска из папки проекта с фактическим портом')
  expect(codexPrompt).toContain('независимый терминал')
  expect(markdown).toContain(codexLessonsMarkdownPath)
  expect(codexPrompt).toMatch(
    /bun run dev --port=3001[\s\S]*исходный каркас[\s\S]*apps\/web\/src\/app\/page\.tsx[\s\S]*bun run check[\s\S]*HTTP 200[\s\S]*Git SHA[\s\S]*diff/,
  )
})

test('индекс для агентов указывает на Markdown и разделы сайта', async () => {
  const response = getIndex()
  expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8')
  const index = await response.text()
  expect(index).toContain(`${siteOrigin}${quickstartMarkdownPath})`)
  expect(index).toContain(`${siteOrigin}${codexLessonsMarkdownPath})`)
  expect(index).toContain(`${siteOrigin}${planningMarkdownPath})`)
  for (const { slug } of docs) {
    expect(index).toContain(`${siteOrigin}/docs/${slug})`)
  }
})

test('руководство ведёт от обсуждения до одной согласованной задачи и сохраняет промпт в Markdown', async () => {
  const response = getPlanning()
  expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8')
  const markdown = await response.text()
  for (const { title, description } of planningSteps) {
    expect(markdown).toContain(`## ${title}\n\n${description}`)
  }
  expect(markdown).toContain(planningPrompt)
  expect(planningPrompt).toMatch(
    /до трёх вопросов[\s\S]*Дождись явного подтверждения[\s\S]*ROADMAP\.md[\s\S]*Дождись моего выбора[\s\S]*После приёмки/,
  )
  expect(planningPrompt).toContain('целое число от 1 до 4')
  expect(planningPrompt).toContain('в YAML-шапку поля id, title, status')
})

test('в Markdown доступны оба режима всех заданий с общей проверкой результата', async () => {
  const response = getLessons()
  expect(response.headers.get('Content-Type')).toBe('text/markdown; charset=utf-8')
  const markdown = await response.text()
  for (const lesson of codexLessons) {
    const prompts = lessonModes.map((mode) => lessonPrompt(lesson, mode))
    expect(new Set(prompts).size).toBe(lessonModes.length)
    for (const prompt of prompts) {
      expect(prompt).toContain('bun run check')
      expect(markdown).toContain(prompt)
    }
  }
})

test('игровой профиль выбирается явно и готовит БД перед запуском', () => {
  expect(createGames).toBe(`npx --yes create-letar@${starterVersion} my-games --example games`)
  expect(setupGames.split('\n')).toEqual(['cd my-games', 'bun run setup:games', runCommand])
})

test('адреса руководств уникальны', () => {
  expect(new Set(docs.map((doc) => doc.slug)).size).toBe(docs.length)
})

test('обе команды обновления используют версию стабильного выпуска', () => {
  const version = starterVersion
  expect(updateStarter).toBe(`bun run update-starter ${version}`)
  expect(updateStarterFallback).toBe(`bun x --package @letar/nx@${version} letar-update-starter ${version}`)
})

test('каждое руководство входит ровно в одну группу', () => {
  expect(guideGroups.flatMap(({ slugs }) => [...slugs]).sort()).toEqual(docs.map(({ slug }) => slug).sort())
})

test('цепочки уроков определены по slug и возвращают к указателю без циклов', () => {
  const routes = [
    ['quickstart', 'game-example', 'tutorial'],
    ['idea-to-roadmap', 'codex-lessons', 'agents'],
    ['vps', 'handoff'],
    ['project', 'updates'],
  ] as const
  const expected = new Map(
    routes.flatMap((route) =>
      route.map((slug, i) => [slug, route[i + 1] ? `/docs/${route[i + 1]}` : '/docs'] as const)
    ),
  )
  for (const { slug } of [...docs].reverse()) {
    expect(getNextGuide(slug).href).toBe(expected.get(slug))
  }
})

test('текстовый старт сохраняет подготовку, первую правку и переход к библиотеке', async () => {
  const text = await getQuickstart().text()
  for (const { anchor } of preparePlatforms) {
    const help = `${siteOrigin}/docs/quickstart#${anchor}`
    expect(text).toContain(help)
    expect(codexPrompt).toContain(help)
  }
  for (const { command, expected } of toolChecks) {
    expect(text).toContain(command)
    expect(text).toContain(expected)
  }
  expect(text).toContain(firstPagePath)
  expect(text).toContain(ownHeading)
  expect(text).toContain(runCommand)
  expect(text).toContain(`${siteOrigin}/docs/game-example#demo`)
})
