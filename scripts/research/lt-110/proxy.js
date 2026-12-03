import { NextResponse } from 'next/server'

// Синтетическая проверка порядка Proxy/Go, без Better Auth и без пользовательских данных.
export function proxy(request) {
  if (request.nextUrl.searchParams.has('protected') && request.cookies.get('benchmark')?.value !== 'allowed') {
    return new Response(null, { status: 401 })
  }
  return NextResponse.next()
}

export const config = {
  matcher: [{ source: '/api/og-go', has: [{ type: 'query', key: 'protected' }] }],
}
