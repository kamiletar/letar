import { type AnsweredQuestionInput, computeScoresCore, type QuizOptionData, type QuizScores } from './scoring-core'

interface CompletedPortion {
  id: string
  completedAt: Date | null
  answers: readonly { questionId: string | null; selectedOption: number }[]
}

interface ProfileQuestion {
  id: string
  sortOrder: number
  options: QuizOptionData[]
}

export function buildProfileHistory(portions: readonly CompletedPortion[], questions: readonly ProfileQuestion[]) {
  const byId = new Map(questions.map((question) => [question.id, question]))
  const cumulative = new Map<string, AnsweredQuestionInput>()
  let profile: Pick<QuizScores, 'normalized' | 'relevantCounts' | 'confidence'> | null = null
  return portions.flatMap(({ id, completedAt, answers }) => {
    if (!completedAt) {
      return []
    }

    let changed = false
    for (const { questionId, selectedOption } of answers) {
      const question = questionId ? byId.get(questionId) : undefined
      if (
        !question || !question.options[selectedOption] || cumulative.get(question.id)?.selectedOption === selectedOption
      ) {
        continue
      }

      cumulative.set(question.id, { sortOrder: question.sortOrder, options: question.options, selectedOption })
      changed = true
    }

    if (changed) {
      const { normalized, relevantCounts, confidence } = computeScoresCore([...cumulative.values()])
      profile = { normalized, relevantCounts, confidence }
    }
    return [{ id, completedAt, profile }]
  })
}
