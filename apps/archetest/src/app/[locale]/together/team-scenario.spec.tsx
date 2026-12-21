import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, expect, it, vi } from 'vitest'
import ru from '../../../../messages/ru.json'
import { readTeam } from './room.action'
import { TeamView } from './team-view'

vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))
vi.mock('./room.action', () => ({ readTeam: vi.fn() }))
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.mocked(readTeam).mockReset()
  localStorage.clear()
})

const ids = ['a', 'b']
const contacts = ['Аня', 'Вера', 'Марк', 'Лев'].map((name, i) => {
  const id = 'abcd'[i]
  return {
    primaryId: id,
    name,
    contactKey: id,
    roles: [{ id, code: id, paired: true, friend: true, kind: 'friends' as const, profiles: true, expires: 2e12 }],
  }
})
function page(count = 4) {
  const list = {
    status: 'list' as const,
    viewerId: 'v',
    rooms: [],
    contacts: contacts.slice(0, count),
    requests: [],
    invitation: null,
  }
  return (
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={ru}>
        <TeamView list={list} ids={ids} close={vi.fn()} />
      </NextIntlClientProvider>
    </ChakraProvider>
  )
}

function snapshot(extra: string[] = []) {
  const scores = (score: number) => [{ code: 'KAN' as const, score }]
  return {
    status: 'team' as const,
    expires: Date.now() + 60000,
    self: scores(60),
    contacts: [...ids, ...extra].map((id) => ({ id, scores: scores([65, 70, 0, 99]['abcd'.indexOf(id)]) })),
  }
}
async function open(count = 4) {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  vi.mocked(readTeam).mockResolvedValueOnce(snapshot())
  const view = render(page(count))
  fireEvent.click(await screen.findByRole('button', { name: count === 2 ? 'Сравнить коллег' : 'Сравнить составы' }))
  const panel = within(screen.getByRole('region', { name: 'Что изменится в работе' }))
  return { ...view, panel, click: (name: string) => fireEvent.click(panel.getByRole('button', { name })) }
}

it('не путает варианты при гонке, сохраняет исходный состав и убирает всё при отзыве', async () => {
  const { panel, click, rerender } = await open()
  const old = Promise.withResolvers<ReturnType<typeof snapshot>>()
  vi.mocked(readTeam).mockReturnValueOnce(old.promise).mockResolvedValueOnce(snapshot()).mockResolvedValueOnce(
    snapshot(['d']),
  )
  click('Марк')
  expect(panel.getByRole('status').textContent).toContain('Сверяем')
  click('Марк')
  click('Лев')
  expect(vi.mocked(readTeam)).toHaveBeenLastCalledWith({ viewer: 'v', ids, alternative: ['a', 'b', 'd'] })
  await panel.findByText(/99%/, { selector: '.scenario-range h3' })
  await act(async () => old.resolve(snapshot(['c'])))
  expect(panel.getByText(/99%/, { selector: '.scenario-range h3' })).toBeTruthy()
  expect(localStorage.length).toBe(0)
  rerender(page(3))
  expect(screen.queryByText(/99%/)).toBeNull()
  expect(screen.queryByText('Лев')).toBeNull()
  expect(screen.getByRole('alert').textContent).toContain('недоступен')
})

it('не запрашивает заново уже доступную пару и не сохраняет локальные роли', async () => {
  const { click, panel } = await open(2)
  for (const name of ['Наставник', 'Руководитель', 'Напарник']) {
    click(name)
    expect(panel.queryByRole('combobox', { name: 'Первый вариант' })).toBeNull()
    expect(panel.queryByRole('combobox', { name: 'Второй вариант' })).toBeNull()
    expect(panel.getByText(/Для обеих пар/)).toBeTruthy()
    expect(panel.getAllByText('Ваш шаг')).toHaveLength(1)
    expect(panel.getByRole('button', { name: /Аня · Кантианство/ })).toBeTruthy()
    expect(panel.getByRole('button', { name: /Вера · Кантианство/ })).toBeTruthy()
  }
  expect(vi.mocked(readTeam)).toHaveBeenCalledTimes(1)
  expect(localStorage.length).toBe(0)
})

it('показывает обеим парам разные шаги, если изменилось взаимодействие', async () => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  vi.mocked(readTeam).mockResolvedValueOnce({
    status: 'team',
    expires: Date.now() + 60000,
    self: [{ code: 'AVD', score: 83 }, { code: 'OBC', score: 78 }],
    contacts: [{ id: 'a', scores: [{ code: 'DIR', score: 86 }] }, { id: 'b', scores: [{ code: 'INA', score: 85 }] }],
  })
  render(page(2))
  fireEvent.click(await screen.findByRole('button', { name: 'Сравнить коллег' }))
  fireEvent.click(screen.getByRole('button', { name: 'Наставник' }))
  const steps = screen.getAllByText('Ваш шаг')
  expect(steps).toHaveLength(2)
  expect(steps[0].nextElementSibling?.textContent).not.toEqual(steps[1].nextElementSibling?.textContent)
})
