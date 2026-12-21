'use client'

import { useEffect, useState } from 'react'
import { formatArchetypeName, PERSONALITY_TYPES } from '../_data/personality-types'
import type { AxisProgress, GuideForecast } from '../_lib/guide-forecast'
import { hasInvalidQuizDraft, readQuizDraft } from '../_lib/quiz-draft'

type Lang = 'ru' | 'en'
export function formatGuideTiming({ low, high, exact }: NonNullable<AxisProgress['range']>, lang: Lang) {
  const n = low === high ? String(low) : low + '–' + high
  if (lang === 'en') {
    return (exact ? '' : low === high ? 'About ' : 'Usually ') + n + (high === 1 ? ' more round' : ' more rounds')
  }
  if (!exact && low === high) { return 'Около ' + n + (high === 1 ? ' порции' : ' порций') }
  const plural = new Intl.PluralRules('ru').select(high)
  return (exact ? 'Ещё ' : 'Обычно ещё ') + n
    + (plural === 'one' ? ' порция' : plural === 'few' ? ' порции' : ' порций')
}

export function useGuideForecast(owner?: string | null) {
  const [response, setResponse] = useState<{ owner: string; data: GuideForecast | null }>()
  useEffect(() => {
    if (!owner || hasInvalidQuizDraft('full', owner)) { return }
    let live = true
    const draft = readQuizDraft('full', owner)
    const started = draft ? { ids: draft.questions.map((q) => q.id), skipped: draft.skipped } : undefined
    void import('../_actions/guide-forecast.action').then(({ getGuideForecast }) => getGuideForecast(owner, started))
      .then((data) => {
        if (live) { setResponse({ owner, data }) }
      }).catch(() => {
        if (live) { setResponse({ owner, data: null }) }
      })
    return () => {
      live = false
    }
  }, [owner])
  return response && response.owner === owner ? response.data : undefined
}

function describe(axis: AxisProgress, lang: Lang) {
  const { answered, total, range, status, target, missing } = axis
  const ru = lang === 'ru'
  const count = ru ? answered + ' из ' + total : answered + ' of ' + total
  if (status === 'complete') {
    return count + (ru ? ' · Все вопросы этой шкалы пройдены.' : ' · All items on this scale are complete.')
  }
  if (status === 'unreachable') {
    return count + (ru
      ? ' · В оставшихся вопросах недостаточно примеров для уточнения.'
      : ' · Too few items remain to reach the next level.')
  }
  if (!range) { return count + (ru ? ' · Достаточно для текущего разбора.' : ' · Enough for this guide.') }
  const goal = target === 5 ? (ru ? 'первого уточнения' : 'a first refinement') : (ru ? 'уточнения' : 'more detail')
  return count + (ru
    ? ' · Для ' + goal + ' ' + (missing === 1
      ? 'нужен ещё один ответ'
      : 'осталось ответить на ' + missing + ' ' + (missing <= 4 ? 'вопроса' : 'вопросов'))
    : ' · ' + missing + ' more for ' + goal)
    + '. ' + formatGuideTiming(range, lang) + '.'
}

export function GuideProgress({ owner, lang }: { owner: string; lang: Lang }) {
  const forecast = useGuideForecast(owner)
  return <CoverageSummary forecast={forecast} lang={lang} />
}

export function CoverageSummary({ forecast, lang }: { forecast: GuideForecast | null | undefined; lang: Lang }) {
  if (!forecast) { return null }
  const ru = lang === 'ru'
  const rows = PERSONALITY_TYPES.flatMap((type) => {
    const axis = forecast.axes[type.code]
    return axis ? [{ axis, name: formatArchetypeName(type, ru) }] : []
  }).sort((a, b) =>
    (a.axis.range?.high ?? Infinity) - (b.axis.range?.high ?? Infinity) || a.axis.missing - b.axis.missing
  )
  const next = rows.find((r) => r.axis.range)
  return (
    <section
      className="hz-panel"
      style={{ maxWidth: '68ch', width: '100%', marginInline: 'auto', textAlign: 'start' }}
      data-print-hide=""
    >
      <strong>{ru ? 'Что ещё можно уточнить' : 'What could become clearer'}</strong>
      <p>
        {next
          ? next.name + ' · ' + describe(next.axis, lang)
          : ru
          ? 'Для текущей инструкции можно остановиться.'
          : 'You can stop here for this guide.'}
      </p>
      {next && (
        <p className="hz-note">
          {forecast.started && (ru ? 'Начатая порция учтена. ' : 'Includes the current round. ')}
          {ru
            ? 'Ориентир по всему профилю, если дальше отвечать без пропусков.'
            : 'Estimate for the full profile, assuming no further skips.'}
        </p>
      )}
      <details>
        <summary className="hz-link" style={{ cursor: 'pointer', paddingBlock: 12 }}>
          {ru ? 'Почему столько и что с другими шкалами?' : 'Why this many? See all scales'}
        </summary>
        <p>
          {ru
            ? 'Балл отражает ваши ответы. Счётчик показывает, сколько разных ситуаций мы учли. Когда их мало, один ответ может сильно изменить картину. Первые подсказки уже можно сверить с собой. Пять и пятнадцать ответов — ориентиры для уточнения. Короткие шкалы остаются предварительными. Новый текст зависит и от самих ответов.'
            : 'Your score reflects your answers. The count shows how many different situations contributed. With few examples, one answer can change a lot. You can already check the first suggestions against your experience. Five and fifteen answers are milestones for refining them. Short scales stay tentative. New wording also depends on the answers.'}
        </p>
        {rows.filter((row) => row !== next).map(({ axis, name }) => (
          <p key={name} style={{ marginBlock: 12 }}>
            <strong>{name}</strong>
            <br />
            {describe(axis, lang)}
          </p>
        ))}
      </details>
    </section>
  )
}
