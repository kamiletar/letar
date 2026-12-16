import type { MetadataRoute } from 'next'
import { ALL_SCALE_CODES } from './[locale]/_data/personality-types'
import { getArchetypePath } from './[locale]/_lib/archetype-path'
import { getPublicPagePaths } from './[locale]/_lib/public-page-urls'

/**
 * Карта сайта для публичных страниц обеих локалей.
 *
 * Кабинет и настройки не входят — они за авторизацией. Dev-роуты не входят —
 * их нет в production-сборке вовсе (см. `[locale]/dev/layout.tsx`).
 *
 * `hreflang` через `alternates.languages`: RU — корневой путь, EN — префикс
 * `/en`. Без этого поисковик считает переводы дублями друг друга.
 */
const PUBLIC_PATHS = [
  { path: '/', priority: 1 },
  { path: '/for-professionals', priority: 0.8 },
  { path: '/privacy', priority: 0.3 },
  { path: '/example', priority: 0.8 },
  { path: '/methodology', priority: 0.7 },
  { path: '/archetypes', priority: 0.7 },
  ...ALL_SCALE_CODES.map((code) => ({ path: getArchetypePath(code), priority: 0.6 })),
] as const

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL
  if (!baseUrl || !URL.canParse(baseUrl)) {
    // Без базового URL абсолютные ссылки построить нельзя, а относительные
    // в sitemap невалидны — честнее отдать пустую карту, чем битую
    return []
  }

  const lastModified = new Date()

  return PUBLIC_PATHS.flatMap(({ path, priority }) => {
    const paths = getPublicPagePaths(path)
    const ru = new URL(paths.ru, baseUrl)
    // Next.js сериализует адрес корневой страницы как origin.
    const languages = { ru: path === '/' ? ru.origin : ru.href, en: new URL(paths.en, baseUrl).href }
    return (['ru', 'en'] as const).map((locale) => ({
      url: languages[locale],
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: locale === 'ru' ? priority : priority * 0.9,
      alternates: { languages },
    }))
  })
}
