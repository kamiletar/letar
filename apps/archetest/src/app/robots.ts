import { isProductionDomain } from '@letar/seo'
import type { MetadataRoute } from 'next'

const PRODUCTION_URL = 'https://archetest.letar.best'

/**
 * Закрываем обход API и dev-превью. Для входа, кабинета и настроек разрешаем
 * прочитать noindex в гостевом ответе. Доступ к данным проверяет сервер.
 *
 * На staging/dev индексация закрыта целиком (§33 PLAN-INFRA.md) — гейт по `NODE_ENV`
 * был бы ложным: `next build` выставляет `production` и на staging тоже (см.
 * [env-files](/.claude/rules/env-files.md)). Правильный гейт — сверка домена с боевым
 * через `@letar/seo`.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isProductionDomain(PRODUCTION_URL)) {
    return { rules: { userAgent: '*', disallow: '/' } }
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/dev/', '/en/dev/'],
    },
    sitemap: `${PRODUCTION_URL}/sitemap.xml`,
  }
}
