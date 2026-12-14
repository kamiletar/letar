import { getBankDirectory } from '@letar/forms/validators/ru'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    return Response.json(await getBankDirectory(), { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return new Response(null, { status: 503, headers: { 'Retry-After': '60' } })
  }
}
