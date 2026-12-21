import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { makeGuideInput } from '../guide/guide-input'
import { GuideReader } from './guide-reader'

vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))
vi.mock('./social-album', () => ({ SocialAlbum: () => null }))

const input = makeGuideInput({
  source: 'session',
  date: '2026-12-18T10:00:00Z',
  bankVersion: 4,
  scoringVersion: 2,
  scores: { SZD: 81, HYI: 72, INA: 74, ALX: 65, AVD: 74, MAC: 89, KAN: 85 },
  relevantCounts: { SZD: 20, HYI: 9, INA: 9, ALX: 17, AVD: 19, MAC: 15, KAN: 21 },
})

it.each(['ru', 'en'] as const)(
  'передаёт в инструкцию только принятую фразу, без личных версий и экспериментов (%s)',
  async (lang) => {
    sessionStorage.clear()
    const ru = lang === 'ru'
    render(<GuideReader lang={lang} input={input} owner={null} />)
    const group = await screen.findByRole('region', { name: ru ? 'Сочетания черт' : 'Traits together' })
    const story = within(group.querySelector('[data-insight="pause"]') as HTMLElement)
    const preview = () => document.querySelector('.guide-export .hz-panel')!.textContent!
    const initial = preview()
    fireEvent.click(story.getByText(ru ? 'Кого я ищу?' : 'Who am I looking for?'))
    fireEvent.click(story.getByText(ru ? 'Посмотреть пример сообщения' : 'Preview a message'))
    expect(story.getByRole('status')).toHaveTextContent(/передышк|break/)
    fireEvent.click(story.getByText(ru ? 'Что можно попробовать' : 'What to try'))
    expect(story.getByText(ru ? 'Изменить условия' : 'Change the setting')).toBeVisible()
    const open = () => fireEvent.click(story.getByText(ru ? 'В мою инструкцию' : 'Use in my guide'))
    open()
    const phrase = (story.getByRole('textbox') as HTMLTextAreaElement).value
    expect(phrase).toMatch(/завтра|tomorrow/)
    expect(preview()).toBe(initial)
    fireEvent.click(story.getByText(ru ? 'Отмена' : 'Cancel'))
    expect(preview()).toBe(initial)
    open()
    fireEvent.click(story.getByText(ru ? 'Применить' : 'Apply'))
    expect(preview()).toContain(phrase)
    expect(preview()).not.toContain(story.getByRole('status').textContent)
    expect(preview()).not.toContain(story.getByText(/Спокойное согласие|A quiet yes/).textContent)
    fireEvent.click(
      within(document.getElementById('guide-pause')!).getByText(ru ? 'Вернуть подсказку' : 'Reset suggestion'),
    )
    expect(preview()).toBe(initial)
    fireEvent.click(screen.getByRole('button', { name: ru ? 'Для коллеги' : 'For a colleague' }))
    await screen.findByText(ru ? 'Читать подробнее' : 'Read in full')
    expect(document.querySelector('.profile-insights')).toBeNull()
    expect(preview()).not.toContain(phrase)
  },
)

it.each(['ru', 'en'] as const)('показывает одно личное объяснение и сворачивает остальные (%s)', async (lang) => {
  sessionStorage.clear()
  const ru = lang === 'ru'
  const { rerender } = render(<GuideReader lang={lang} input={input} owner={null} />)
  await screen.findByText(ru ? 'Читать подробнее' : 'Read in full')
  const stories = () => Array.from(document.querySelectorAll<HTMLDetailsElement>('[data-insight]'))
  expect(stories().map((s) => s.dataset.insight)).toEqual(['pause', 'choice', 'solitude'])
  expect(stories().map((s) => s.open)).toEqual([true, false, false])
  const pause = within(stories()[0]!)
  fireEvent.click(pause.getByText(ru ? 'Почему так?' : 'Why this suggestion?'))
  expect(pause.getByText(/AVD/)).toHaveTextContent('19')
  expect(pause.getByText(/ALX/)).toHaveTextContent('17')
  expect(pause.getByText(/2026/)).toBeVisible()
  expect(pause.getByRole('link', { name: /К главе|Go to chapter/ })).toHaveAttribute('href', '#guide-pause')
  expect(document.getElementById('guide-pause')).not.toBeNull()
  expect(stories()[2]).toHaveTextContent(/9 из 9|9 of 9/)
  fireEvent.click(within(document.getElementById('guide-pause')!).getByText(ru ? 'Скрыть тему' : 'Hide topic'))
  expect(stories().map((s) => s.dataset.insight)).toEqual(['choice', 'solitude'])
  expect(stories()[0]?.open).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: ru ? 'Для близкого' : 'For someone close' }))
  expect(stories()).toHaveLength(0)
  rerender(
    <GuideReader
      lang={lang}
      owner={null}
      input={{ ...input, source: 'cumulative', visibleCodes: ['AVD', 'SZD', 'MAC'] }}
    />,
  )
  await screen.findByText(ru ? 'Читать подробнее' : 'Read in full')
  expect(stories()).toHaveLength(0)
})
