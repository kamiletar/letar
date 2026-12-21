import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import { afterEach, expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import { LeadReport } from './lead-report'
import type { Point } from './model'
import { SharedReport } from './shared-report'

vi.mock('@/i18n/navigation', () => ({ Link: 'a' }))

afterEach(cleanup)

const mine: Point[] = [{ code: 'NAR', score: 90 }]
const other: Point[] = [{ code: 'INA', score: 80 }]

it('показывает основания и отдельные действия, сохраняет участников и меняет договорённость при смене перспективы', () => {
  const display = (points: Point[]) => (
    <NextIntlClientProvider locale="ru" messages={{}}>
      <LeadReport mine={mine} other={points} host name="Саша" />
    </NextIntlClientProvider>
  )
  const view = render(display(other))
  expect(screen.getByRole('heading', { name: 'Руководитель и сотрудник' })).toBeTruthy()
  const manager = within(screen.getByTestId('lead-manager'))
  const employee = within(screen.getByTestId('lead-employee'))
  expect(manager.getByText('Вы').classList.contains('hz-self')).toBe(true)
  expect(manager.getByText(/NAR.*90%/)).toBeTruthy()
  expect(employee.getByText(/INA.*80%/)).toBeTruthy()
  expect(screen.getByText(/шкалы с достаточным покрытием/)).toBeTruthy()
  const before = screen.getByTestId('lead-agreement').textContent

  fireEvent.click(screen.getByRole('button', { name: 'Мной руководят' }))
  expect(manager.getByText('Саша').classList.contains('hz-peer')).toBe(true)
  expect(manager.getByText(/INA.*80%/)).toBeTruthy()
  expect(employee.getByText(/NAR.*90%/)).toBeTruthy()
  expect(screen.getByTestId('lead-agreement').textContent).not.toBe(before)

  view.rerender(display([]))
  expect(screen.getByText(/Для разбора нужны доступные результаты обоих/)).toBeTruthy()
  expect(screen.queryByTestId('lead-agreement')).toBeNull()
  expect(screen.queryByText(/NAR.*90%/)).toBeNull()
})

it('показывает отдельное пустое состояние на английском для открытых профилей без подходящих шкал', () => {
  render(
    <NextIntlClientProvider locale="en" messages={{}}>
      <LeadReport mine={mine} other={[{ code: 'INA', score: 0 }]} host={false} name="Sam" />
    </NextIntlClientProvider>,
  )
  expect(screen.getByRole('heading', { name: 'Manager and employee' })).toBeTruthy()
  expect(screen.getByText(/The shared scores do not point to a specific situation yet/)).toBeTruthy()
  expect(screen.queryByTestId('lead-agreement')).toBeNull()
})

it('на английском выбирает вторую ситуацию, основанную на другой паре шкал', () => {
  render(
    <NextIntlClientProvider locale="en" messages={{}}>
      <LeadReport
        mine={[...mine, { code: 'DIR', score: 72 }]}
        other={[...other, { code: 'AVD', score: 70 }]}
        host={false}
        name="Sam"
      />
    </NextIntlClientProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Feedback' }))
  expect(screen.getByRole('heading', { name: 'Direct feedback and a pause before replying' })).toBeTruthy()
  expect(within(screen.getByTestId('lead-manager')).getByText(/DIR.*72%/)).toBeTruthy()
  expect(within(screen.getByTestId('lead-employee')).getByText(/AVD.*70%/)).toBeTruthy()
  expect(screen.getByTestId('lead-agreement').textContent).toContain('one required change')
})

it('открывает разбор сразу в рабочей теме и сбрасывает перспективу при выходе из неё', () => {
  const topicKey = 'lead-test-topic'
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale="en" messages={en}>
        <SharedReport kind="friends" mine={mine} other={other} host name="Sam" topicKey={topicKey} />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  expect(screen.queryByRole('heading', { name: 'Manager and employee' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Work' }))
  const panel = screen.getByRole('region', { name: 'Manager and employee' })
  expect(within(panel).getByTestId('lead-agreement')).toBeTruthy()
  fireEvent.click(within(panel).getByRole('button', { name: 'I’m managed' }))
  expect(localStorage.getItem(topicKey)).toBe('work')
  fireEvent.click(screen.getByRole('button', { name: 'Communication' }))
  expect(screen.queryByRole('region', { name: 'Manager and employee' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Work' }))
  expect(screen.getByRole('button', { name: 'I manage' }).getAttribute('aria-pressed')).toBe('true')
  localStorage.removeItem(topicKey)
})
