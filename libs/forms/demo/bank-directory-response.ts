import { getBankDirectory } from '../src/lib/validators/ru'

export async function bankDirectoryResponse() {
  try {
    return Response.json(await getBankDirectory(), { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return new Response(null, { status: 503, headers: { 'Retry-After': '60' } })
  }
}
