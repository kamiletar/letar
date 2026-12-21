import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ALL_SCALE_CODES } from '../_data/personality-types'
import { GuideReader } from './guide-reader'

vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))
vi.mock('./social-album', () => ({ SocialAlbum: () => null }))
const input = {
  source: 'session',
  date: null,
  bankVersion: 4,
  scoringVersion: 2,
  visibleCodes: ALL_SCALE_CODES,
  scores: { SZD: 88, INA: 75, DPR: 86 },
  relevantCounts: { SZD: 22, INA: 7, DPR: 27 },
} as const

it.each(['ru', 'en'] as const)('читает, редактирует и скрывает тему без переноса между адресатами %s', async (lang) => {
  sessionStorage.clear()
  const ru = lang === 'ru'
  render(<GuideReader input={input} lang={lang} owner={null} />)
  await screen.findByText(ru ? 'Читать подробнее' : 'Read in full')
  const chapter = document.querySelector<HTMLElement>('[data-guide-chapter="quiet"]')!
  expect(chapter).toBeVisible()
  expect(screen.getByText(ru ? 'Читать подробнее' : 'Read in full')).toBeVisible()
  fireEvent.click(within(chapter).getByText(ru ? 'Написать по-своему' : 'Use my own words'))
  const inputBox = within(chapter).getByRole('textbox')
  fireEvent.change(inputBox, { target: { value: 'Только для меня' } })
  fireEvent.click(within(chapter).getByText(ru ? 'Применить' : 'Apply'))
  expect(within(chapter).getByText('Только для меня')).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: ru ? 'Для коллеги' : 'For a colleague' }))
  await screen.findByText(ru ? 'Читать подробнее' : 'Read in full')
  expect(screen.queryByText('Только для меня')).toBeNull()
  expect(document.querySelector('[data-guide-chapter="period"]')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: ru ? 'Для себя' : 'For me' }))
  fireEvent.click(
    within(document.querySelector<HTMLElement>('[data-guide-chapter="quiet"]')!).getByText(
      ru ? 'Скрыть тему' : 'Hide topic',
    ),
  )
  expect(screen.queryByText('Только для меня')).toBeNull()
  expect(screen.getByText(/Вернуть тему|Restore topic/)).toBeVisible()
})
