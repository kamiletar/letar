'use client'

import { useId, useLayoutEffect, useRef, useState } from 'react'
import { instructionRequest } from './instruction-history'
import './instruction-print.css'

interface PrintProps {
  owner: string
  roomId: string
  publicationId: string
  ru: boolean
}

// У нескольких адресатов на экране один системный диалог. Поздний ответ для предыдущего
// выбора не должен ни открыть второй диалог, ни добавить в документ чужие абзацы.
let current: AbortController | undefined

function printLines(lines: string[], job: AbortController) {
  const sheet = document.createElement('article')
  sheet.dataset.instructionPrint = ''
  sheet.dataset.printActive = ''
  sheet.dataset.horizon = 'paper'
  for (const line of lines) {
    const paragraph = document.createElement('p')
    paragraph.textContent = line
    sheet.append(paragraph)
  }

  // Next обновляет заголовок страницы после серверного действия. Временный первый
  // title задаёт нейтральное имя файла, не перезаписывая заголовок приложения.
  const title = document.createElement('title')
  const fileName = 'Archetest-Guide'
  const ensureTitle = () => {
    if (title.textContent !== fileName) { title.textContent = fileName }
    if (document.head.querySelector('title') !== title) { document.head.prepend(title) }
  }
  const observer = new MutationObserver(ensureTitle)
  const { signal } = job
  signal.addEventListener('abort', () => {
    sheet.remove()
    delete document.body.dataset.instructionOnly
    observer.disconnect()
    title.remove()
  }, { once: true })
  let started = false
  window.addEventListener('beforeprint', () => {
    started = true
  }, { signal })
  window.addEventListener('afterprint', () => job.abort(), { signal })
  document.body.dataset.instructionOnly = ''
  document.body.append(sheet)
  ensureTitle()
  observer.observe(document.head, { childList: true, subtree: true, characterData: true })
  window.print()
  return started
}

/** Личная печать из проверенного предпросмотра владельца без доступа к контактам. */
export function printGuidePreview(lines: string[]) {
  current?.abort()
  const job = new AbortController()
  current = job
  window.addEventListener('pagehide', () => job.abort(), { signal: job.signal })
  try {
    if (!printLines(lines, job)) { job.abort() }
  } catch (error) {
    job.abort()
    throw error
  }
  return job
}

/** Печать только действующей выдачи автора. Содержимое редактора в экспорт не передаётся. */
export function InstructionPrint({ owner, roomId, publicationId, ru }: PrintProps) {
  const note = useId()
  const request = useRef<AbortController | null>(null)
  const [state, setState] = useState<'idle' | 'checking' | 'printing' | 'unavailable' | 'error'>('idle')
  const busy = state === 'checking' || state === 'printing'

  useLayoutEffect(() => {
    return () => request.current?.abort()
  }, [owner, roomId, publicationId, ru])

  async function print(button: HTMLButtonElement) {
    if (busy) { return }
    current?.abort()
    const job = new AbortController()
    current = job
    request.current = job
    job.signal.addEventListener('abort', () => {
      current = undefined
      request.current = null
      setState('idle')
    }, { once: true })
    window.addEventListener('pagehide', () => job.abort(), { signal: job.signal })
    setState('checking')
    const result = await instructionRequest({ op: 'read', viewer: owner, roomId })
    if (job.signal.aborted) { return }
    if (!button.isConnected || button.closest('details:not([open])')) {
      job.abort()
      return
    }
    const outgoing = result.status === 'read' ? result.outgoing : null
    if (outgoing?.id !== publicationId || !outgoing.lines.length || !outgoing.lines.every((line) => line.trim())) {
      job.abort()
      setState('unavailable')
      return
    }
    setState('printing')
    try {
      if (printLines(outgoing.lines, job)) { return }
    } catch {
      // Системная печать может быть запрещена в браузере.
    }
    job.abort()
    setState('error')
  }

  return (
    <div data-print-hide="">
      <button
        type="button"
        className="hz-link"
        aria-describedby={note}
        aria-busy={busy}
        aria-disabled={busy}
        onClick={(event) => void print(event.currentTarget)}
      >
        {ru ? 'Печать / PDF' : 'Print / PDF'}
      </button>
      <p id={note} className="hz-note">
        {ru
          ? 'Выберите «Сохранить как PDF». Отзыв доступа не удалит сохранённые копии.'
          : 'Choose “Save as PDF”. Revoking access won’t delete saved copies.'}
      </p>
      <p role="status" className={state === 'error' || state === 'unavailable' ? 'hz-error' : 'hz-note'}>
        {state === 'checking' && (ru ? 'Проверяем доступ…' : 'Checking access…')}
        {state === 'unavailable' && (ru
          ? 'Не удалось подтвердить доступ к этой версии. Проверьте подключение и обновите список.'
          : 'Could not verify access to this version. Check your connection and refresh the list.')}
        {state === 'error' && (ru
          ? 'Не удалось открыть окно печати. Попробуйте ещё раз.'
          : 'Could not open the print dialog. Try again.')}
      </p>
    </div>
  )
}
