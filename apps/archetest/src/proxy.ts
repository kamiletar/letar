import createIntlMiddleware from 'next-intl/middleware'
import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { routing } from './i18n/routing'

const intlMiddleware = createIntlMiddleware(routing)

/**
 * Next.js 16 Proxy
 *
 * Совмещает i18n routing через next-intl.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Напечатанные QR-коды и сохранённые ссылки ведут на основной тест той же локали.
  if (/^\/(?:ru\/|en\/)?express\/?$/.test(pathname)) {
    const destination = request.nextUrl.clone()
    destination.pathname = pathname.startsWith('/en/') ? '/en/test' : '/ru/test'
    destination.searchParams.delete('kiosk')
    return NextResponse.redirect(destination, 308)
  }

  // API routes — пропускаем intl middleware
  if (pathname.startsWith('/api/')) {
    return NextResponse.next()
  }

  return intlMiddleware(request)
}

export default proxy

// ⚠️ matcher — литерал, не вызов buildIntlMatcher(). Next.js статически парсит `config.matcher`
// через AST (без исполнения модуля) для построения routes-manifest — `CallExpression` он не
// умеет разворачивать: "Unsupported node type "CallExpression" at "config.matcher"", билд падает
// на "Invalid segment configuration export detected" (см. .claude/docs/nextjs-standalone-tracing.md
// или commit 6655f165, тот же фикс в apps/kami/src/proxy.ts).
// /sign-in расположен вне [locale] и должен миновать языковое перенаправление.
// Значение сгенерировано buildIntlMatcher({ excludePrefixes: ['api', '_next', '_vercel', 'sign-in'],
// metadataRoutes: ['icon', 'apple-icon'] }) — дрейф литерала от опций ловит proxy.spec.ts.
export const config = {
  matcher: ['/((?!api|_next|_vercel|sign-in|icon|apple-icon|.*\\..*).*)', '/'],
}
