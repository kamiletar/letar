import { describe, expect, it, vi } from 'vitest'
import LocaleLayout, { generateMetadata } from './layout'

vi.mock('@letar/analytics', () => ({ UmamiScript: () => null }))
vi.mock('@letar/ui', () => ({ AnalyticsGate: () => null }))
vi.mock('@/app/_components/providers', () => ({ Providers: () => null }))
vi.mock('@/app/_components/ui/toaster', () => ({ AppToaster: () => null }))
vi.mock('./_components/cookie-consent', () => ({ CookieConsent: () => null }))
vi.mock('./_components/header', () => ({ Header: () => null }))
vi.mock('next/navigation', (importOriginal) => importOriginal())
vi.mock('next-intl/server', () => ({
  getMessages: vi.fn(async () => ({})),
  getTranslations: vi.fn(async () => (key: string) => key),
  setRequestLocale: vi.fn(),
}))

describe('локаль страницы', () => {
  it.each(['ru', 'en'])('рендерит поддерживаемую локаль %s', async (locale) => {
    const params = Promise.resolve({ locale })
    await expect(LocaleLayout({ params, children: null })).resolves.toMatchObject({ props: { lang: locale } })
    await expect(generateMetadata({ params })).resolves.toMatchObject({ robots: { index: true } })
  })

  it('отклоняет имя отсутствующего файла вместо рендера главной и её метаданных', async () => {
    const params = Promise.resolve({ locale: 'at215-missing-page.html' })

    await expect(LocaleLayout({ params, children: null })).rejects.toHaveProperty(
      'digest',
      'NEXT_HTTP_ERROR_FALLBACK;404',
    )
    await expect(generateMetadata({ params })).rejects.toHaveProperty('digest', 'NEXT_HTTP_ERROR_FALLBACK;404')
  })
})
