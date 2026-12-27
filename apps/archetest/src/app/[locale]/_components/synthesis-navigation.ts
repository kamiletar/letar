'use client'

import { type MouseEvent, useEffect, useRef, useState } from 'react'

export type ReadingTab = 'portrait' | 'situations' | 'charts' | 'guide'
export const homeAnchor = {
  portrait: 'profile-summary',
  situations: 'situations',
  charts: 'charts',
  guide: 'my-instruction',
}

export function tabFor(id: string): ReadingTab {
  if (id.startsWith('axis-') || ['charts', 'quiz-result-radar', 'report-hexagram'].includes(id)) { return 'charts' }
  if (
    ['my-instruction', 'legacy-instruction', 'instruction-title', 'together'].includes(id) || id.startsWith('guide-')
    || id.startsWith('line-')
  ) { return 'guide' }
  if (
    id.startsWith('scene-') || ['situations', 'result-story', 'result-practice', 'work-with-me'].includes(id)
  ) { return 'situations' }
  return 'portrait'
}

// Переходы между главами доступны через «Назад». Внутреннее раскрытие не плодит записей истории.
export function useReadingNavigation() {
  const [id, setId] = useState('profile-summary')
  const root = useRef<HTMLDivElement>(null)
  const [last, setLast] = useState(homeAnchor)
  const marks = useRef(new Map<string, { y: number; focus: HTMLElement | null; folds: number[] }>())
  const frame = useRef(0)
  const tab = tabFor(id)
  function remember() {
    const focus = document.activeElement
    marks.current.set(id, {
      y: window.scrollY,
      folds: Array.from(document.getElementById(id)?.querySelectorAll('details') ?? []).flatMap((el, i) =>
        el.open ? [i] : []
      ),
      focus: focus instanceof HTMLElement && !focus.closest('.synthesis-nav') ? focus : null,
    })
    setLast((previous) => previous[tab] === id ? previous : { ...previous, [tab]: id })
  }
  function reveal(next: string, resume: boolean) {
    setId(next)
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      // У осей нет собственного элемента. Фокус переносим на панель с выбранной шкалой.
      const target = document.getElementById(next.startsWith('axis-') ? 'quiz-result-radar' : next)
        ?? root.current?.querySelector<HTMLElement>('[data-reading-panel]:not([hidden])')
      const mark = resume && marks.current.get(next)
      if (mark && (next.startsWith('reading-') || next.startsWith('trait-'))) {
        target?.querySelectorAll('details').forEach((el, i) => {
          el.open = mark.folds.includes(i)
        })
      }
      if (mark && mark.y > 0) {
        if (mark.focus?.isConnected) { mark.focus.focus({ preventScroll: true }) }
        else { target?.focus({ preventScroll: true }) }
        window.scrollTo(0, mark.y)
        return
      }
      const details = target?.closest('details')
      if (details) { details.open = true }
      target?.focus({ preventScroll: true })
      if (next === 'profile-summary' && !document.getElementById('quiz-results') && window.scrollY > 0) {
        window.scrollTo(0, 0)
      } else { target?.scrollIntoView?.({ block: 'start' }) }
    })
  }
  useEffect(() => {
    function follow() {
      const hash = window.location.hash.slice(1)
      reveal(hash && hash !== 'quiz-results' ? hash : 'profile-summary', true)
    }
    if (window.location.hash && window.location.hash !== '#quiz-results') { follow() }
    window.addEventListener('hashchange', follow)
    return () => {
      window.removeEventListener('hashchange', follow)
      cancelAnimationFrame(frame.current)
    }
  }, [])
  function go(next: string, resume = false) {
    remember()
    if (window.location.hash !== '#' + next) {
      const oldURL = window.location.href
      window.history.pushState(null, '', '#' + next)
      // Радар и оглавление полного отчёта также следят за прежними якорями.
      window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: window.location.href }))
    }
    reveal(next, resume)
  }
  function click(event: MouseEvent<HTMLDivElement>) {
    if (
      event.defaultPrevented || event.button !== 0 || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey
    ) { return }
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
    if (!link || link.target || !link.hash) { return }
    const next = link.hash.slice(1)
    if (
      !root.current?.contains(document.getElementById(next)) && !/^(reading-|trait-|scene-|guide-|axis-)/.test(next)
      && next !== 'quiz-results'
    ) { return }
    event.preventDefault()
    go(next, link.hasAttribute('data-resume'))
  }
  function destination(key: ReadingTab) {
    return tab === key ? homeAnchor[key] : last[key]
  }
  return { root, id, tab, go, click, destination, portraitId: tab === 'portrait' ? id : last.portrait }
}
