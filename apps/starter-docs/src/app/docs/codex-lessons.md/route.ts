import { codexLessonsMarkdown } from '@/app/_codex-lessons'

export const dynamic = 'force-static'

export function GET() {
  return new Response(codexLessonsMarkdown, { headers: { 'Content-Type': 'text/markdown; charset=utf-8' } })
}
