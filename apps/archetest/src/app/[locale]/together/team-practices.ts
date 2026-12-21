import type { TeamPattern } from './team-patterns'
import { teamPracticeCopy, teamPracticeTitles } from './team-practice-copy'

export type TeamPractice = {
  id: keyof typeof teamPracticeTitles
  title: string
  action: string
  check: string
  sign: string
  pattern: TeamPattern
}

export function teamPractices(patterns: TeamPattern[], lang: string): TeamPractice[] {
  const language = lang === 'ru' ? 0 : 1
  const byProcess = new Map<TeamPractice['id'], TeamPractice>()

  // Сохраняем порядок наблюдений и предлагаем по одному эксперименту на процесс.
  for (const pattern of patterns) {
    const practice = teamPracticeCopy[pattern.code]
    const action = practice?.[pattern.kind === 'split' ? 'split' : 'shared']
    if (!practice || !action || byProcess.has(practice.id)) { continue }

    const { id, check, sign } = practice
    byProcess.set(id, {
      id,
      title: teamPracticeTitles[id][language],
      action: action[language],
      check: check[language],
      sign: sign[language],
      pattern,
    })
  }

  return Array.from(byProcess.values())
}
