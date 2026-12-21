import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { analyseTeam, type TeamMember } from './team-analysis'
import { TeamReport } from './team-report'

vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))
const scrollIntoView = HTMLElement.prototype.scrollIntoView
beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn())
  HTMLElement.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  HTMLElement.prototype.scrollIntoView = scrollIntoView
})

const members: TeamMember[] = Array.from({ length: 8 }, (_, index) => ({
  id: String(index),
  name: 'Alex ' + index,
  scores: [
    { code: 'KAN', score: 65 },
    { code: index % 2 ? 'MAC' : 'OBC', score: 80 + index },
  ],
}))

function report(team: TeamMember[], locale: string) {
  return (
    <NextIntlClientProvider locale={locale} messages={locale === 'ru' ? ru : en}>
      <TeamReport members={team} back={null} save={null} />
    </NextIntlClientProvider>
  )
}

it.each(['ru', 'en'])('команда · %s · опора и контраст с неполными данными ведут к разным графикам', async (locale) => {
  const team = members.slice(0, 5).map((m, i): TeamMember => ({
    ...m,
    scores: i === 4 ? [m.scores[0]] : [m.scores[0], { code: 'OBC', score: [0, 10, 90, 100][i] }],
  }))
  const { container, rerender } = render(report(team, locale))
  const patterns = container.querySelector<HTMLElement>('.team-patterns')!
  expect(patterns).toBeTruthy()
  const view = within(patterns)
  expect(patterns.querySelectorAll('button[aria-pressed]')).toHaveLength(2)
  expect(patterns.textContent).toContain(locale === 'ru' ? 'Другое объяснение' : 'Another explanation')
  fireEvent.click(view.getByRole('button', { name: /На триадах|On the triads/ }))
  await waitFor(() => expect(document.activeElement?.id).toBe('team-triads'))
  expect(container.querySelector('#team-triads [aria-pressed=true]')?.textContent).toBe('KAN')
  fireEvent.click(patterns.querySelector('button[aria-pressed=false]')!)
  expect(patterns.textContent).toContain(locale === 'ru' ? '4 из 5' : '4 of 5')
  const rows = patterns.querySelectorAll('li')
  expect(rows[0].textContent).toContain('0%')
  expect(rows[4].textContent).toContain(locale === 'ru' ? 'Нет данных' : 'No data')
  const toRadar = view.getByRole('button', { name: /На радаре|On the radar/ })
  fireEvent.click(toRadar)
  await waitFor(() => expect(document.activeElement?.id).toBe('team-charts'))
  fireEvent.click(
    within(document.getElementById('team-charts')!).getByRole('button', { name: /К разбору|Back to report/ }),
  )
  expect(document.activeElement).toBe(toRadar)
  rerender(report(team.slice(0, 3), locale))
  expect(container.querySelector('.team-patterns')?.textContent).not.toContain('Alex 4')
  expect(container.querySelector('.team-patterns')?.textContent).toContain(locale === 'ru' ? '3 из 3' : '3 of 3')
})

it('длинный список наблюдений помещает в один выбор и открывает основание выбранной практики', async () => {
  const team = members.slice(0, 4).map((m, i): TeamMember => ({
    ...m,
    scores: [
      { code: 'OBC', score: 58 },
      { code: 'KAN', score: 95 },
      { code: 'AVD', score: 72 },
      { code: 'DIR', score: i % 2 ? 90 : 10 },
    ],
  }))
  render(report(team, 'ru'))
  const choose = screen.getByRole('combobox', { name: /Наблюдения/ }) as HTMLSelectElement
  expect(choose.options).toHaveLength(4)
  fireEvent.change(choose, { target: { value: 'AVD' } })
  expect(screen.getByRole('heading', { name: 'Возражения, которые не прозвучали' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Выпуск' }))
  fireEvent.click(screen.getByRole('button', { name: /Основание/ }))
  await waitFor(() => expect(choose.value).toBe('OBC'))
  expect(screen.getByRole('heading', { name: 'Когда закончить проверку' })).toBeTruthy()
})

it.each(['ru', 'en'])('команда · %s · смена перспективы не меняет состав и исчезает без основания', async (locale) => {
  const { container, rerender } = render(report(members, locale))
  const section = container.querySelector<HTMLElement>('#team-practices')!
  expect(section).toBeTruthy()
  const form = within(section)
  const role = form.getByRole('combobox', { name: /Для кого совет|Perspective/ })
  const before = container.querySelector('.team-byline')?.textContent
  const fetchSpy = vi.fn()
  vi.stubGlobal('fetch', fetchSpy)
  const situations = {
    participant: /Свой шаг|Your next step/,
    lead: /Встреча один на один|One-on-one/,
    architect: /Обсуждение решения|Design review/,
    product: /Смена приоритетов|Changing priorities/,
    hr: /Адаптация и наставничество|Onboarding and mentoring/,
    manager: /Между командами|Between teams/,
    psychologist: /Встреча с посредником|Facilitated meeting/,
  }
  for (const [value, name] of Object.entries(situations)) {
    fireEvent.change(role, { target: { value } })
    expect(form.getByRole('heading', { name })).toBeTruthy()
    expect(section.querySelectorAll('input, textarea').length).toBe(0)
    expect(container.querySelector('.team-byline')?.textContent).toBe(before)
  }
  expect(form.getByRole('heading', { name: /Когда проверить|When to check/ })).toBeTruthy()
  expect(form.getAllByRole('combobox')).toHaveLength(1)
  expect(fetchSpy).not.toHaveBeenCalled()
  expect(section.textContent).not.toContain('Alex')
  fireEvent.click(form.getByRole('button', { name: /Основание|Based on/ }))
  await waitFor(() => expect(document.activeElement?.id).toBe('team-story'))
  rerender(report(members.map((m) => ({ ...m, scores: [] })), locale))
  expect(container.querySelector('#team-practices')).toBeNull()
})

it.each(['ru', 'en'])('команда · %s · выбор из 28 пар сохраняет обе метки, основания и возврат', async (locale) => {
  const { container } = render(report(members, locale))
  const pair = analyseTeam(members, locale).pairs.at(-1)!
  const cells = container.querySelectorAll('.team-match')
  expect(cells).toHaveLength(28)
  const last = cells[27]
  expect(last.getAttribute('aria-label')).toContain(pair.left.name)
  expect(last.getAttribute('aria-label')).toContain(pair.right.name)
  const series = () =>
    [...container.querySelectorAll('svg[role="group"]')].map((svg) =>
      [...svg.querySelectorAll('[data-series]')].map((g) => g.getAttribute('data-series'))
    )
  const all = members.map((m) => m.id)
  expect(series()).toEqual([all, all])
  const marks = [...container.querySelectorAll('.team-key svg')].map((svg) => svg.innerHTML)
  expect(new Set(marks).size).toBe(8)
  const marker = within(container.querySelector<HTMLElement>('.team-key')!).getByRole('button', { name: 'Alex 3' })
  fireEvent.click(marker)
  expect(marker.getAttribute('aria-pressed')).toBe('true')
  expect(container.querySelectorAll('[data-series][opacity="0.15"]')).toHaveLength(14)
  expect(container.querySelectorAll('[data-series="3"][opacity="1"]')).toHaveLength(2)
  fireEvent.click(marker)
  expect(container.querySelectorAll('[data-series][opacity="0.15"]')).toHaveLength(0)

  fireEvent.click(last)
  await waitFor(() => expect(document.activeElement?.id).toBe('team-pair-detail'))
  const detail = document.getElementById('team-pair-detail')!
  const { title, plus, risk, mine, theirs } = pair.insight
  for (const line of [title, plus, risk, mine, theirs]) { expect(detail.textContent).toContain(line) }
  const compare = within(detail).getByRole('button', { name: /Сравнить на графиках|Compare on charts/ })
  fireEvent.click(compare)
  await waitFor(() => expect(document.activeElement?.id).toBe('team-charts'))
  expect(series()).toEqual([['6', '7'], ['6', '7']])
  expect([...container.querySelectorAll('.team-key svg')].map((svg) => svg.innerHTML)).toEqual(marks.slice(6))
  expect(container.querySelectorAll('thead th')).toHaveLength(3)
  const graphs = within(document.getElementById('team-charts')!)
  fireEvent.click(graphs.getByRole('button', { name: /К разбору|Back to report/ }))
  expect(document.activeElement).toBe(compare)
  fireEvent.click(detail.querySelectorAll('.team-basis')[1])
  await waitFor(() => expect(document.activeElement?.id).toBe('team-triads'))
  expect(container.querySelector('#team-triads [aria-pressed=true]')?.textContent).toBe('MAC')
  fireEvent.click(graphs.getByRole('button', { name: /Вся команда|Whole team/ }))
  expect(series()).toEqual([all, all])
})

it('сохраняет выбранную пару при переходе к списку и позволяет пройти все пары с каждым участником', () => {
  const { container } = render(report(members, 'ru'))
  const selector = screen.getByRole('combobox', { name: 'Участник' }) as HTMLSelectElement
  const matches = () => [...container.querySelectorAll('.team-match[data-visible=true]')]
  fireEvent.click(container.querySelectorAll('.team-match')[27])
  expect(matches().some((button) => button.getAttribute('aria-pressed') === 'true')).toBe(true)
  for (const member of members) {
    fireEvent.change(selector, { target: { value: member.id } })
    expect(matches()).toHaveLength(7)
    expect(matches().map((button) => button.querySelector('bdi')?.textContent)).toEqual(
      members.filter((other) => other !== member).map((other) => other.name),
    )
    expect(container.querySelector('#team-pair-detail')).toBeNull()
  }
})

it('не предлагает пустую пару и убирает прежние выводы и фильтр при потере данных', async () => {
  const team = members.slice(0, 3)
  const { container, rerender } = render(report(team, 'ru'))
  fireEvent.click(container.querySelector('.team-match')!)
  fireEvent.click(screen.getByRole('button', { name: 'Сравнить на графиках' }))
  await waitFor(() => expect(container.querySelectorAll('[data-series]')).toHaveLength(4))
  rerender(report([team[0], { ...team[1], scores: [] }, team[2]], 'ru'))
  expect(container.querySelectorAll('.team-match')).toHaveLength(1)
  expect(container.querySelector('#team-pair-detail')).toBeNull()
  expect(container.querySelectorAll('[data-series]')).toHaveLength(6)
  expect(container.textContent).not.toContain('81%')
  rerender(report(team.map((m) => ({ ...m, scores: [] })), 'ru'))
  expect(container.querySelector('.team-match, #team-charts')).toBeNull()
})
