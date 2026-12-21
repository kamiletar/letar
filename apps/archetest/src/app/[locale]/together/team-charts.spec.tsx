import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import type { Point } from './model'
import { axes } from './overlay'
import type { TeamMember } from './team-analysis'
import { TeamCharts } from './team-charts'

vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))
afterEach(cleanup)

const members: TeamMember[] = [
  { id: 'a', name: 'Alex', scores: [{ code: 'ANT', score: 0 }, { code: 'MAC', score: 20 }] },
  { id: 'b', name: 'Sam', scores: [{ code: 'MAC', score: 42 }] },
  { id: 'c', name: 'Chris', scores: axes('all').map((code) => ({ code, score: 78.5 })) },
]

it.each(['ru', 'en'])('команда · %s · ноль, пропуск и три контура на обеих фигурах', (locale) => {
  const messages = locale === 'ru' ? ru : en
  const { container } = render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <TeamCharts members={members} selected="ANT" onSelect={vi.fn()} />
    </NextIntlClientProvider>,
  )
  const [radar, triads] = container.querySelectorAll('svg[role="group"]')
  expect(radar.querySelectorAll('[data-axis]')).toHaveLength(27)
  expect(triads.querySelectorAll('[data-axis]')).toHaveLength(6)
  expect(triads.closest('#team-triads')?.getAttribute('tabindex')).toBe('-1')
  expect(container.querySelectorAll('[aria-live="polite"]')).toHaveLength(1)
  expect(radar.querySelector('[aria-pressed="true"]')?.textContent).toBe('ANT')
  expect(triads.querySelector('[aria-pressed="true"]')?.textContent).toBe('PSY')
  for (const chart of [radar, triads]) {
    const [a, b, c] = chart.querySelectorAll('[data-series]')
    expect(a.querySelector('circle[cx="180"][cy="180"]')).toBeTruthy()
    expect(b.querySelectorAll('rect')).toHaveLength(1)
    expect(b.querySelector('polygon, polyline')).toBeNull()
    expect(c.querySelectorAll('polygon')).toHaveLength(chart === radar ? 1 : 2)
    const readout = chart.closest('article')?.querySelector('[aria-live]')?.textContent
    expect(readout).toContain('0%')
    expect(readout).toContain(locale === 'ru' ? 'Нет данных' : 'No data')
    expect(readout).toContain(locale === 'ru' ? '78,5%' : '78.5%')
    expect(readout).toContain(messages.profileSections.triadDescriptions.ANT)
    for (const person of members) { expect(readout).toContain(person.name) }
  }
  expect(triads.querySelectorAll('[data-series="0"] polyline')).toHaveLength(1)
  expect(container.querySelectorAll('tbody tr')).toHaveLength(27)
})

it('связывает выбор в отчёте, мышь, клавиатуру и списки, удаляет отозванный профиль', () => {
  const onSelect = vi.fn()
  const chart = (selected: Point['code'], team = members) => (
    <NextIntlClientProvider locale="ru" messages={ru}>
      <TeamCharts members={team} selected={selected} onSelect={onSelect} />
    </NextIntlClientProvider>
  )
  const { container, rerender } = render(chart('DIR'))
  const [radar, triads] = screen.getAllByRole('combobox') as HTMLSelectElement[]
  expect(radar.value).toBe('DIR')
  expect(radar.options).toHaveLength(27)
  expect(triads.options).toHaveLength(6)
  fireEvent.change(radar, { target: { value: 'OBC' } })
  expect(onSelect).toHaveBeenLastCalledWith('OBC')
  fireEvent.click(screen.getByRole('button', { name: /^PSY ·/ }))
  expect(onSelect).toHaveBeenLastCalledWith('ANT')
  rerender(chart('ANT'))
  expect(triads.value).toBe('ANT')
  expect(radar.value).toBe('ANT')
  fireEvent.keyDown(screen.getByRole('button', { name: /^PSY ·/ }), { key: 'ArrowRight' })
  expect(onSelect).toHaveBeenLastCalledWith('KAN')
  expect(document.activeElement?.textContent).toBe('KAN')
  rerender(chart('KAN', members.slice(0, 2)))
  expect(container.textContent).not.toContain('Chris')
  expect(container.textContent).not.toContain('78,5%')
  expect(container.querySelectorAll('svg[role="group"] [data-series]')).toHaveLength(4)
})
