import { planningMarkdown } from '@/app/_codex-planning'

export const dynamic = 'force-static'

export function GET() {
  return new Response(planningMarkdown, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
