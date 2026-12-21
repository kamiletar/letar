'use client'

import type { Kind } from './model'
import { Choice, useCopy } from './ui'

export function useContexts() {
  const { tr } = useCopy()
  return {
    couple: tr('В паре', 'Partners'),
    friends: tr('Друзья', 'Friends'),
    work: tr('Коллеги', 'Colleagues'),
    family: tr('Семья', 'Family'),
    home: tr('Общий дом', 'Housemates'),
  } satisfies Record<Kind, string>
}

export function ContextPicker({ kind, choose }: { kind: Kind; choose: (value: Kind) => void }) {
  const { tr } = useCopy()
  const topics = {
    friends: tr('Общение', 'Communication'),
    work: tr('Работа', 'Work'),
    couple: tr('В паре', 'Partners'),
    family: tr('Семья', 'Family'),
    home: tr('Быт', 'Home'),
  } satisfies Record<Kind, string>
  return (
    <div className="pair-context">
      <div className="hz-row" role="group" aria-label={tr('Тема разбора', 'Report topic')}>
        {(Object.keys(topics) as Kind[]).map((k) => (
          <Choice key={k} aria-pressed={kind === k} onClick={() => choose(k)}>{topics[k]}</Choice>
        ))}
      </div>
      <p className="hz-note">{tr('Выбор темы виден только вам.', 'Only you can see your choice of topic.')}</p>
    </div>
  )
}
