// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { buildIntlMatcher, findUndeclaredMetadataRoutes } from '@letar/i18n-proxy'
import { NextRequest } from 'next/server.js'
import { describe, expect, it } from 'vitest'
import { proxy } from './proxy'

describe('язык превью и посетителей', () => {
  it.each([
    ['TelegramBot (like TwitterBot)', '/', 'en', '', '/ru'],
    ['TelegramBot/1.0', '/shop', 'en', 'NEXT_LOCALE=en', '/ru/shop'],
    ['TelegramBot', '/en/shop', 'ru', 'NEXT_LOCALE=ru', '/en/shop'],
    ['TelegramBot', '/', '', '', '/ru'],
    ['Mozilla/5.0', '/', 'en', '', '/en'],
    ['Mozilla/5.0', '/', 'ru', 'NEXT_LOCALE=en', '/en'],
    ['Mozilla/5.0 Telegram/11.0', '/', 'en', '', '/en'],
    ['Mozilla/5.0', '/', 'ru', '', '/ru'],
  ])('%s %s %s %s → %s', async (agent, path, language, cookie, expected) => {
    const request = new NextRequest('https://example.org' + path + '?preview=test', {
      headers: { 'user-agent': agent, 'accept-language': language, cookie, host: 'example.org' },
    })
    const response = await proxy(request)
    const location = response.headers.get('location')
    const target = new URL(location ?? response.headers.get('x-middleware-rewrite') ?? request.url)
    expect(target.pathname).toBe(expected)
    expect(target.search).toBe('?preview=test')
    if (agent.startsWith('TelegramBot')) {
      expect(location).toBeNull()
      expect(response.headers.has('set-cookie')).toBe(false)
    }
  })
})

describe('proxy matcher', () => {
  it('перечисляет все metadata-роуты приложения явно (иначе next-intl middleware даст на них 404)', () => {
    const appDir = join(__dirname, 'app')
    // должно совпадать с metadataRoutes в proxy.ts (сейчас — ни одного)
    const declared: string[] = []

    expect(findUndeclaredMetadataRoutes(appDir, declared)).toEqual([])
  })

  it('литерал matcher в proxy.ts не разошёлся с опциями buildIntlMatcher', () => {
    // config.matcher в proxy.ts ОБЯЗАН быть литералом (Next.js статически парсит его AST без
    // исполнения модуля, вызов функции не поддерживает). Поэтому проверяем исходный текст.
    const source = readFileSync(join(__dirname, 'proxy.ts'), 'utf-8')
    const match = source.match(/matcher:\s*\[\s*'((?:[^'\\]|\\.)*)'/)
    if (!match) { throw new Error('Не удалось найти литерал config.matcher в proxy.ts') }
    const actualPattern = match[1].replaceAll('\\\\', '\\')

    const [expectedPattern] = buildIntlMatcher({
      excludePrefixes: ['api', '_next', '_vercel', 'admin'],
    })

    expect(actualPattern).toBe(expectedPattern)
  })
})
