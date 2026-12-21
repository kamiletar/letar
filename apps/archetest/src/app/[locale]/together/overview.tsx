'use client'

import { CopyChoice } from '../_components/copy-choice'
import { useCopy } from './ui'

type DuoProps = { host: boolean; name: string; first: string; second: string }

// Реплики берём только из подготовленных рекомендаций. Это варианты, а не слова участников.
function phrase(step: string) {
  // Самостоятельные образцы речи начинаются с заглавной буквы. Вставки вроде «стоп» остаются в совете.
  const match = step.match(/«(\p{Lu}[^»]+)»|“(\p{Lu}[^”]+)”/u)
  if (!match) { return undefined }
  return { text: match[1] ?? match[2], full: match[0], start: match.index ?? 0 }
}

export function Voices({ host, name, first, second }: DuoProps) {
  const { tr } = useCopy()
  const same = first === second
  return (
    <div className="pair-stack">
      {(same ? [first] : [first, second]).map((step, i) => {
        const quote = phrase(step)
        return (
          <div key={i} className={`hz-voice ${same ? 'pair-both' : host === (i === 0) ? 'hz-self' : 'hz-peer'}`}>
            <strong>{same ? tr('Каждому из вас', 'For both of you') : i === 0 ? tr('Вы', 'You') : name}</strong>{' '}
            <span className="hz-note">
              · {quote ? tr('Можно сказать так', 'You could say') : tr('Что попробовать', 'What to try')}
            </span>
            <p className="hz-quote">{quote?.full ?? step}</p>
          </div>
        )
      })}
    </div>
  )
}

export function Duo({ host, name, first, second, copy = false }: DuoProps & { copy?: boolean }) {
  const { tr } = useCopy()
  const same = first === second
  return (
    <div className="hz-spread">
      {(same ? [first] : [first, second]).map((step, i) => {
        const quote = copy ? phrase(step) : undefined
        // Вынесем завершающую реплику отдельно. Середину предложения не разрываем.
        const separate = quote && /^\.?$/u.test(step.slice(quote.start + quote.full.length))
        return (
          <div key={i} className="pair-step">
            <h3 className="hz-title">
              <span className={same ? '' : host === (i === 0) ? 'hz-self' : 'hz-peer'}>
                {same ? tr('Каждому из вас', 'For both of you') : i === 0 ? tr('Вы', 'You') : name}
              </span>
            </h3>
            {separate
              ? (
                <>
                  <p className="hz-copy">{step.slice(0, quote.start)}</p>
                  <p className="hz-quote">{step.slice(quote.start)}</p>
                </>
              )
              : <p className="hz-copy">{step}</p>}
            {quote && <CopyChoice key={quote.text} value={quote.text} />}
          </div>
        )
      })}
    </div>
  )
}
