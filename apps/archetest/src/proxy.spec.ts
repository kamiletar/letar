import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { buildIntlMatcher, findUndeclaredMetadataRoutes } from '@letar/i18n-proxy'
import { NextRequest } from 'next/server'
import { describe, expect, it } from 'vitest'
import { config, proxy } from './proxy'

const origin = 'https://example.com'

describe('язык по адресу', () => {
  it.each(['/', '/methodology', '/en', '/en/methodology'])('%s не зависит от языка браузера и cookie', async (path) => {
    const ru = path.replace(/^\/en/, '') || '/'
    const en = ru === '/' ? '/en' : '/en' + ru
    for (const language of ['', 'ru', 'en']) {
      for (const locale of ['', 'ru', 'en']) {
        const headers = new Headers()
        if (language) { headers.set('accept-language', language) }
        if (locale) { headers.set('cookie', 'NEXT_LOCALE=' + locale) }
        const response = await proxy(new NextRequest(origin + path, { headers }))
        expect(response.status).toBe(200)
        expect(response.headers.get('x-middleware-request-x-next-intl-locale')).toBe(path === en ? 'en' : 'ru')
        expect(response.headers.get('link')).toContain(`<${origin}${ru}>; rel="alternate"; hreflang="ru"`)
        expect(response.headers.get('link')).toContain(`<${origin}${en}>; rel="alternate"; hreflang="en"`)
      }
    }
  })

  it('старый /ru ведёт на русский адрес даже после выбора английского языка', async () => {
    const headers = { 'accept-language': 'en', cookie: 'NEXT_LOCALE=en' }
    const response = await proxy(new NextRequest(origin + '/ru/methodology', { headers }))
    expect(response.status).toBe(307)
    expect(response.headers.get('location')).toBe(origin + '/methodology')
  })

  it.each([['/express', '/test'], ['/ru/express', '/test'], ['/en/express', '/en/test']])(
    'старая ссылка %s ведёт на %s за один переход',
    async (source, target) => {
      const headers = { 'accept-language': 'en', cookie: 'NEXT_LOCALE=en' }
      const response = await proxy(new NextRequest(origin + source + '?kiosk=1&utm_source=qr', { headers }))
      expect(response.status).toBe(308)
      const destination = origin + target + '?utm_source=qr'
      expect(response.headers.get('location')).toBe(destination)
      expect((await proxy(new NextRequest(destination, { headers }))).status).toBe(200)
    },
  )
})

describe('proxy matcher', () => {
  it('перечисляет все metadata-роуты приложения явно (иначе next-intl middleware даст на них 404)', () => {
    const appDir = join(__dirname, 'app')
    // должно совпадать с metadataRoutes в proxy.ts
    const declared = ['icon', 'apple-icon']

    expect(findUndeclaredMetadataRoutes(appDir, declared)).toEqual([])
  })

  it('литерал matcher в proxy.ts не разошёлся с опциями buildIntlMatcher', () => {
    // Next.js должен суметь прочитать matcher статически, без вызова buildIntlMatcher.
    expect(readFileSync(join(__dirname, 'proxy.ts'), 'utf-8')).toMatch(/matcher:\s*\[\s*'/)
    const expected = buildIntlMatcher({
      excludePrefixes: ['api', '_next', '_vercel', 'sign-in'],
      metadataRoutes: ['icon', 'apple-icon'],
    })

    expect(config.matcher).toEqual(expected)
  })
})
