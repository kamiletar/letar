import { createTranslator } from 'next-intl'
import { expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { generateMetadata as getScale } from '../archetypes/[code]/page'
import { generateMetadata as getGuide } from '../archetypes/page'
import { generateMetadata as getExample } from '../example/page'
import { generateMetadata as getProfessionals } from '../for-professionals/page'
import { generateMetadata as getMethodology } from '../methodology/page'
import { generateMetadata as getPrivacy } from '../privacy/page'

vi.mock('next-intl/server', () => ({
  getTranslations: ({ locale, namespace }: { locale: string; namespace: keyof typeof ru | 'forProfessionals.meta' }) =>
    createTranslator({ locale, namespace, messages: locale === 'ru' ? ru : en }),
  setRequestLocale: vi.fn(),
}))
vi.mock('next/navigation', () => ({ notFound: vi.fn() }))
vi.mock('@/i18n/navigation', () => ({ Link: vi.fn() }))
vi.mock('../example/_components/example-view', () => ({ ExampleView: vi.fn() }))
vi.mock('../for-professionals/_components/for-professionals-view', () => ({ ForProfessionalsView: vi.fn() }))

it.each(['ru', 'en'] as const)('%s: публичные внутренние страницы дают собственное превью', async (locale) => {
  const copy = locale === 'ru' ? ru : en
  const params = Promise.resolve({ locale, code: 'par' })
  const pages = [
    { path: '/example', metadata: await getExample({ params }) },
    { path: '/methodology', metadata: await getMethodology({ params }) },
    { path: '/for-professionals', metadata: await getProfessionals({ params }) },
    { path: '/archetypes', metadata: await getGuide({ params }) },
    { path: '/archetypes/par', metadata: await getScale({ params }) },
    { path: '/privacy', metadata: await getPrivacy({ params }) },
  ]

  expect(pages[0].metadata.title).toMatch(locale === 'ru' ? /Пример отчёта/ : /Sample report/)
  expect(new Set(pages.map(({ metadata }) => metadata.title)).size).toBe(pages.length)
  for (const { path, metadata } of pages) {
    const canonical = locale === 'ru' ? path : `/en${path}`
    expect(metadata.title).toBeTruthy()
    expect(metadata.description).toBeTruthy()
    expect(metadata.alternates).toEqual({ canonical, languages: { ru: path, en: `/en${path}` } })
    expect(metadata.openGraph).toMatchObject({
      title: metadata.title,
      description: metadata.description,
      url: canonical,
      siteName: copy.meta.siteName,
      locale: locale === 'ru' ? 'ru_RU' : 'en_US',
    })
  }
})
