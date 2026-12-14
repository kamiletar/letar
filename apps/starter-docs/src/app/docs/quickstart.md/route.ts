import { quickstartMarkdown } from '@/app/_quickstart'

export const dynamic = 'force-static'

export function GET() {
  return new Response(quickstartMarkdown, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
