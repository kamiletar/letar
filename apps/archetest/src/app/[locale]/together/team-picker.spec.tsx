import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, expect, it, vi } from 'vitest'
import { sameTeam, savedTeams, saveTeams, TeamEntry } from './team-picker'

vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))
afterEach(() => {
  cleanup()
  localStorage.clear()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
})

const people = Array.from({ length: 8 }, (_, index) => ({ id: String(index), name: 'Контакт ' + index }))
const ids = people.map(({ id }) => id)

it('читает прежние и новые закладки только в своём аккаунте и целиком, учитывает состав без порядка', () => {
  const max = ids.slice(0, 7)
  const old = ids.slice(0, 2)
  expect(saveTeams('owner', [old, max, ids, ['0', '0', '1'], ['0'], ['0', 'x']])).toBe(true)
  expect(savedTeams('owner', people)).toEqual([old, max])
  expect(savedTeams('owner', people.filter(({ id }) => id !== '5'))).toEqual([old])
  expect(savedTeams('other', people)).toEqual([])
  expect(sameTeam(max, [...max].reverse())).toBe(true)
  expect(sameTeam(old, max)).toBe(false)
  expect(sameTeam(max, old)).toBe(false)
  expect(sameTeam(['0', '0'], old)).toBe(false)
})

it('разрешает выбрать 2–7 контактов, освободить место и заменить участника', () => {
  HTMLDialogElement.prototype.showModal = function() {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function() {
    this.open = false
  }
  const open = vi.fn()
  const contacts = people.map(({ name, id }) => ({
    primaryId: id,
    name,
    contactKey: id,
    roles: [{ id, code: id, paired: true, friend: true, kind: 'friends' as const, profiles: true, expires: 2e12 }],
  }))
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="ru" messages={{}}>
        <TeamEntry
          list={{ status: 'list', viewerId: 'a', rooms: [], contacts, requests: [], invitation: null }}
          busy={false}
          open={open}
        />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Собрать команду' }))
  const dialog = within(screen.getByRole('dialog'))
  const person = (id: number) => dialog.getByRole('button', { name: people[id].name }) as HTMLButtonElement
  const submit = dialog.getByRole('button', { name: 'Показать разбор' }) as HTMLButtonElement
  fireEvent.click(person(0))
  expect(submit.disabled).toBe(true)
  for (let i = 1; i < 7; i++) { fireEvent.click(person(i)) }
  expect(submit.disabled).toBe(false)
  expect(person(7).disabled).toBe(true)
  fireEvent.click(person(3))
  fireEvent.click(person(7))
  fireEvent.click(submit)
  expect(open).toHaveBeenCalledWith(['0', '1', '2', '4', '5', '6', '7'])
})
