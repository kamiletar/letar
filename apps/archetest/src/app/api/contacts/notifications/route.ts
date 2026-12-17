import { roomAction } from '@/app/[locale]/together/room.action'

export async function GET() {
  const result = await roomAction({ op: 'notices' })
  return Response.json(
    { count: result.status === 'notices' ? result.count : 0 },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
