'use client'

import { buildPrompt } from '@/lib/build-prompt'
import { useRef, useState } from 'react'
import { useSkin } from './skin/skin-context'

export function PromptPreview({ lang }: { lang: 'ru' | 'en' }) {
  const { adapter } = useSkin()
  const [assistant, setAssistant] = useState<'Codex' | 'Claude'>('Codex')
  const [feedback, setFeedback] = useState<{ text: string; message: string }>()
  const preview = useRef<HTMLTextAreaElement>(null)
  const ru = lang === 'ru'
  const text = buildPrompt(adapter, lang, assistant)
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setFeedback({ text, message: ru ? 'Запрос скопирован' : 'Prompt copied' })
    } catch {
      if (preview.current?.value !== text) { return }
      preview.current.focus()
      preview.current.select()
      setFeedback({ text, message: ru ? 'Скопируйте выделенный текст вручную.' : 'Copy the selected text manually.' })
    }
  }
  return (
    <div className="not-prose grid min-w-0 gap-3 rounded-xl border border-fd-border p-4">
      <label>
        {ru ? 'Помощник' : 'Assistant'}{' '}
        <select
          className="rounded border bg-fd-background p-2"
          value={assistant}
          onChange={(event) => setAssistant(event.target.value === 'Claude' ? 'Claude' : 'Codex')}
        >
          <option>Codex</option>
          <option>Claude</option>
        </select>
      </label>
      <textarea
        className="w-full rounded-lg bg-fd-muted p-3 text-sm"
        aria-label={ru ? 'Текст запроса' : 'Prompt text'}
        ref={preview}
        readOnly
        rows={12}
        value={text}
      />
      <button type="button" onClick={copy} className="rounded-lg bg-fd-primary p-3 text-fd-primary-foreground">
        {ru ? 'Копировать запрос' : 'Copy prompt'}
      </button>
      <span role="status">{feedback?.text === text ? feedback.message : null}</span>
    </div>
  )
}
