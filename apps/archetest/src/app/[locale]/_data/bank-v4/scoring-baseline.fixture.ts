import questions from '../../../../../prisma/questions-dump.json'
import type { AnsweredQuestionInput, QuizOptionData } from '../../_lib/scoring-core'

const questionsByNumber = new Map(questions.map((question) => [question.sortOrder + 1, question]))

function answer(number: number, selectedOption: number): AnsweredQuestionInput {
  const question = questionsByNumber.get(number)
  if (!question) {
    throw new Error(`Не найден вопрос №${number} из эталона банка 3`)
  }
  return { sortOrder: question.sortOrder, selectedOption, options: JSON.parse(question.options) as QuizOptionData[] }
}

const fourBor = [answer(5, 2), answer(15, 0), answer(31, 0), answer(40, 0)]

/** Синтетические ответы на вопросы исходного банка. Пропущенный вопрос не входит в расчёт. */
export const bankV3Cases = {
  threshold: [...fourBor, answer(1946, 0)],
  missingScale: [answer(1946, 0)],
  measuredZero: [answer(5, 0)],
  repeated: [...fourBor, answer(5, 2)],
  absent: [],
  borComparison: [
    ...fourBor,
    answer(9, 1),
    answer(25, 0),
    answer(32, 0),
    answer(34, 0),
    answer(44, 0),
    answer(61, 1),
    answer(11, 0),
    answer(13, 0),
    answer(1946, 0),
    answer(1947, 0),
  ],
}
