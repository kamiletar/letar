import { type ReactNode, useEffect, useRef, useState } from 'react'
import { GUIDE_TEXT_LIMIT } from '../_lib/guide-edits'

export function GuideDraft({ ru, initial, apply, children, label, chapter }: {
  ru: boolean
  initial: string
  apply: (text: string) => void
  children?: ReactNode
  label?: string
  chapter?: string
}) {
  const [draft, edit] = useState<string>()
  const input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (draft !== undefined) { input.current?.focus() }
  }, [draft])

  if (draft === undefined) {
    return (
      <div className="hz-row">
        <button type="button" className="hz-link" onClick={() => edit(initial)}>
          {label ?? (ru ? 'Написать по-своему' : 'Use my own words')}
        </button>
        {children}
      </div>
    )
  }
  return (
    <div className="guide-draft">
      {chapter && <strong>{chapter}</strong>}
      <label>
        {ru ? 'Ваш текст заменит эту главу' : 'Your wording will replace this chapter'}
        <textarea
          className="hz-field"
          ref={input}
          value={draft}
          rows={5}
          maxLength={GUIDE_TEXT_LIMIT}
          onChange={(e) => edit(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') { edit(undefined) }
          }}
        />
      </label>
      <div className="hz-row">
        <button
          type="button"
          className="hz-button"
          disabled={!draft.trim()}
          onClick={() => {
            apply(draft.trim())
            edit(undefined)
          }}
        >
          {ru ? 'Применить' : 'Apply'}
        </button>
        <button type="button" className="hz-link" onClick={() => edit(undefined)}>
          {ru ? 'Отмена' : 'Cancel'}
        </button>
      </div>
    </div>
  )
}
