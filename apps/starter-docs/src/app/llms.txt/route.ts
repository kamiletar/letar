import { llmsIndex } from '@/app/_quickstart'

export const dynamic = 'force-static'

export function GET() {
  return new Response(llmsIndex, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
