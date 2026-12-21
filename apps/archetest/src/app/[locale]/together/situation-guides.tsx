'use client'

import { careGuide, careMatch } from './care-guide'
import { focusGuide, focusMatch } from './focus-guide'
import type { Insight } from './interactions'
import type { Kind } from './model'
import { Duo } from './overview'
import { pauseGuide, pauseMatch } from './pause-guide'
import { useCopy } from './ui'

const guides = [
  { id: 'pause', matches: pauseMatch, build: pauseGuide },
  { id: 'focus', matches: focusMatch, build: focusGuide },
  { id: 'care', matches: careMatch, build: careGuide },
]

interface Props {
  kind: Kind
  name: string
  host: boolean
  active: Insight
  insights: Insight[]
  onChart: (row: Insight, origin: string) => void
}

/** Оси определяют только порядок и основание примеров. Роль в разговоре выбирают сами участники. */
export function SituationGuides({ kind, name, host, active, insights, onChart }: Props) {
  const { tr, lang } = useCopy()
  const choices = guides.map(({ id, matches, build }) => {
    const match = matches(active) ? active : insights.find(matches)
    return { id, match, guide: build(kind, lang, host, match) }
  })
  const rank = (row?: Insight) => row === active ? 0 : row ? 1 : 2
  return (
    <div className="pair-guides">
      <h3 className="hz-title">{tr('Примеры для двоих', 'Examples for the two of you')}</h3>
      {choices.sort((a, b) => rank(a.match) - rank(b.match)).map(({ id, match, guide }) => (
        <details key={id} name="pair-guide">
          <summary id={'guide-' + id}>{guide.title}</summary>
          <div className="pair-stack">
            <p className="hz-copy">{guide.intro}</p>
            {match
              ? (
                <div>
                  <p className="hz-note">{tr('Возможная ситуация', 'Possible situation')} · {match.title}</p>
                  <button
                    type="button"
                    className="hz-link"
                    onClick={() => onChart(match, 'guide-' + id)}
                  >
                    {tr('Проверить на графике', 'Check the chart')} · {match.left.code}
                    {match.left.code !== match.right.code && ' × ' + match.right.code} ↑
                  </button>
                </div>
              )
              : (
                <p className="hz-note">
                  {tr('Общий пример без привязки к баллам', 'General example, independent of scores')}
                </p>
              )}
            <Duo host={host} name={name} first={guide.mine} second={guide.theirs} copy />
            <div>
              {guide.details.map(({ title, text }) => (
                <details key={title}>
                  <summary>{title}</summary>
                  <p className="hz-copy">{text}</p>
                </details>
              ))}
            </div>
          </div>
        </details>
      ))}
    </div>
  )
}
