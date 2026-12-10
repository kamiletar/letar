// Старые записи банка и сохранённые черновики содержат условия в одной строке.
const ruFrequency =
  /^(?<context>Вспомните одни безопасные близкие отношения, в которых вы хотите сохранять связь, и отвечайте о них\. )?За последние шесть месяцев (?<question>как часто [^?]+\?) (?<skip>Если таких ситуаций не было или ответить трудно, пропустите вопрос\.)$/u
const enFrequency =
  /^(?<context>Think of one safe close relationship you want to maintain and answer about that relationship\. )?Over the past six months, (?<question>how often [^?]+\?) (?<skip>If you have not experienced such situations or cannot answer, skip this question\.)$/u

export function getQuestionCopy(scenario: string) {
  const [question, ...notes] = scenario.split(/\r?\n\r?\n/u)
  if (notes.length > 0) {
    return { question, note: notes.join('\n\n') }
  }

  const ru = ruFrequency.exec(question)?.groups
  const frequency = ru ?? enFrequency.exec(question)?.groups
  if (!frequency) {
    return { question, note: '' }
  }

  const period = ru ? 'Учитывайте последние шесть месяцев.' : 'Consider the past six months.'
  return {
    question: frequency.question[0].toUpperCase() + frequency.question.slice(1),
    note: `${frequency.context ?? ''}${period} ${frequency.skip}`,
  }
}
