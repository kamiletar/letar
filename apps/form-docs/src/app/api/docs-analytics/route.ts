export const dynamic = 'force-dynamic'

export function GET() {
  // Читаем публичные настройки из окружения контейнера после сборки статических страниц.
  const env = process.env
  const websiteId = env.NEXT_PUBLIC_UMAMI_WEBSITE_ID
  const scriptUrl = env.NEXT_PUBLIC_UMAMI_SCRIPT_URL
  if (!websiteId || scriptUrl !== 'https://stats.letar.best/script.js') {
    return new Response(null, { status: 204 })
  }
  return Response.json({ websiteId, scriptUrl }, { headers: { 'Cache-Control': 'no-store' } })
}
