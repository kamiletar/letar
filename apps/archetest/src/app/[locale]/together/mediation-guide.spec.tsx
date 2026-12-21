import { cleanup, render } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, expect, it, vi } from 'vitest'
import type { Theme } from './interaction-scenes'
import { MediationGuide } from './mediation-guide'
import { analyseTeam } from './team-analysis'

vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))
afterEach(cleanup)

it('различает паузу и передачу задачи в одной теме доверия, даже при смене сторон', () => {
  const pause = [
    { id: 'a', name: 'А', scores: [{ code: 'PAR' as const, score: 82 }] },
    { id: 'b', name: 'Б', scores: [{ code: 'SZD' as const, score: 81 }] },
  ]
  for (const members of [pause, [...pause].reverse()]) {
    const [pair] = analyseTeam(members, 'ru').pairs
    expect(pair.insight.theme).toBe('trust')
    const { container } = render(
      <NextIntlClientProvider locale="ru" messages={{}}>
        <MediationGuide insight={pair.insight} />
      </NextIntlClientProvider>,
    )
    expect(container.textContent).toContain('пауза')
    expect(container.textContent).not.toContain('передачи задачи')
  }
})

it.each(['ru', 'en'])('подготовка к разговору · %s · меняется с темой, без баллов и персональных заметок', (lang) => {
  const [pair] = analyseTeam([
    { id: 'left', name: 'Анна', scores: [{ code: 'OBC', score: 81 }] },
    { id: 'right', name: 'Катя', scores: [{ code: 'MAC', score: 78 }] },
  ], lang).pairs
  const show = (theme: Theme) => (
    <NextIntlClientProvider locale={lang} messages={{}}>
      <MediationGuide {...pair} insight={{ ...pair.insight, theme }} />
    </NextIntlClientProvider>
  )
  const { container, rerender } = render(show('space'))
  const details = container.querySelector('details')!
  expect(details.open).toBe(false)
  expect(details.textContent).toContain(lang === 'ru' ? 'сосредоточ' : 'focus')
  expect(details.textContent).not.toMatch(/81|78|MAC|OBC/)
  expect(container.querySelector('input,textarea,form,a')).toBeNull()
  rerender(show('feedback'))
  expect(details.textContent).toContain(lang === 'ru' ? 'правк' : 'edit')
  expect(details.textContent).not.toContain(lang === 'ru' ? 'сосредоточ' : 'focus')
})
