import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { FormI18nProvider } from '../../../i18n'
import { Form } from '../../'

const TestWrapper = ({ children }: { children: ReactNode }) => (
  <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>
)

const defaultSchedule = {
  monday: { open: '09:00', close: '18:00' },
  tuesday: { open: '09:00', close: '18:00' },
  wednesday: { open: '09:00', close: '18:00' },
  thursday: { open: '09:00', close: '18:00' },
  friday: { open: '09:00', close: '18:00' },
  saturday: null,
  sunday: null,
}

describe('FieldSchedule', () => {
  it('локализует предупреждение и доступные имена, сохраняя значения и идентификаторы при смене языка', async () => {
    const submit = vi.fn()
    const initialValue = {
      first: { monday: { open: '18:00', close: '09:00' }, tuesday: null },
      second: { monday: { open: '09:00', close: '18:00' }, tuesday: null },
    }
    const example = (locale: string) => (
      <FormI18nProvider locale={locale}>
        <Form initialValue={initialValue} onSubmit={submit}>
          <Form.Field.Schedule
            name="first"
            label="График 1"
            helperText="Часы офиса"
            days={['monday', 'tuesday']}
            dayNames={{ monday: 'Пн' }}
          />
          <Form.Field.Schedule name="second" label="График 2" days={['monday', 'tuesday']} offLabel="Перерыв" />
          <Form.Button.Submit>Сохранить</Form.Button.Submit>
        </Form>
      </FormI18nProvider>
    )
    const { container, rerender } = render(example('ru'), { wrapper: TestWrapper })
    const warning = 'Время окончания должно быть позже времени начала (Пн)'
    const first = within(container.querySelector<HTMLElement>('[data-field-name="first"]')!)
    const second = within(container.querySelector<HTMLElement>('[data-field-name="second"]')!)
    expect(first.getByRole('checkbox', { name: 'Пн' })).toBeChecked()
    expect(first.getByRole('checkbox', { name: 'Вторник' })).not.toBeChecked()
    expect(first.getByText('Выходной')).toBeVisible()
    expect(second.getByText('Перерыв')).toBeVisible()
    expect(first.getByText('Быстрые действия')).toBeVisible()
    expect(first.getByRole('status')).toHaveTextContent(warning)
    const start = first.getByLabelText('Пн, начало')
    const end = first.getByLabelText('Пн, конец')
    const otherStart = second.getByLabelText('Понедельник, начало')
    const otherEnd = second.getByLabelText('Понедельник, конец')
    for (const input of [start, end]) {
      expect(input).toHaveAccessibleDescription(`Часы офиса ${warning}`)
      expect(input).toHaveAttribute('aria-invalid', 'true')
    }
    const ids = [start.id, end.id, otherStart.id, otherEnd.id]
    expect(ids.every(Boolean)).toBe(true)
    expect(new Set(ids).size).toBe(4)

    rerender(example('en'))
    expect(first.getByRole('status')).toHaveTextContent('End time must be after start time (Пн)')
    expect(first.getByLabelText('Пн, start').id).toBe(ids[0])
    expect(first.getByLabelText('Пн, end').id).toBe(ids[1])
    expect(start).toHaveValue('18:00')
    expect(end).toHaveValue('09:00')
    rerender(example('es-ES'))
    expect(first.getByText('Day off')).toBeVisible()
    expect(first.getByRole('status')).toHaveTextContent('End time must be after start time (Пн)')
    expect(second.getByLabelText('Monday, start').id).toBe(ids[2])
    expect(second.getByLabelText('Monday, end').id).toBe(ids[3])

    fireEvent.change(end, { target: { value: '19:00' } })
    expect(first.getByRole('status')).toBeEmptyDOMElement()
    expect(start).toHaveAccessibleDescription('Часы офиса')
    expect(end).not.toHaveAttribute('aria-invalid', 'true')
    fireEvent.click(screen.getByText('Сохранить'))
    await waitFor(() =>
      expect(submit.mock.calls[0]?.[0]).toEqual({
        ...initialValue,
        first: { ...initialValue.first, monday: { open: '18:00', close: '19:00' } },
      })
    )
  })

  it('с клавиатуры копирует только в видимый вторник и сохраняет скрытую среду при отправке', async () => {
    const user = userEvent.setup()
    const submit = vi.fn()
    const schedule = {
      monday: { open: '09:00', close: '18:00' },
      tuesday: null,
      wednesday: { open: '13:00', close: '14:00' },
    }
    render(
      <Form initialValue={{ schedule }} onSubmit={submit}>
        <Form.Field.Schedule name="schedule" days={['monday', 'tuesday']} />
        <Form.Button.Submit>Сохранить</Form.Button.Submit>
      </Form>,
      { wrapper: TestWrapper },
    )
    const copy = screen.getByRole('button', { name: 'Copy Monday to Tuesday' })
    await user.tab()
    expect(copy).toHaveFocus()
    await user.keyboard('{Enter}')
    fireEvent.click(screen.getByText('Сохранить'))
    await waitFor(() =>
      expect(submit.mock.calls[0]?.[0]).toEqual({
        schedule: { ...schedule, tuesday: schedule.monday },
      })
    )
  })

  it('для полной недели копирует Пн во все будни и сохраняет выходные', async () => {
    const submit = vi.fn()
    const differentHours = { open: '13:00', close: '14:00' }
    const schedule = {
      ...defaultSchedule,
      tuesday: null,
      wednesday: differentHours,
      thursday: null,
      friday: differentHours,
      saturday: differentHours,
    }
    render(
      <Form initialValue={{ schedule }} onSubmit={submit}>
        <Form.Field.Schedule name="schedule" />
        <Form.Button.Submit>Сохранить</Form.Button.Submit>
      </Form>,
      { wrapper: TestWrapper },
    )
    fireEvent.click(screen.getByRole('button', { name: 'Copy Monday to visible weekdays' }))
    fireEvent.click(screen.getByText('Сохранить'))
    await waitFor(() =>
      expect(submit.mock.calls[0]?.[0]).toEqual({
        schedule: {
          ...schedule,
          tuesday: schedule.monday,
          wednesday: schedule.monday,
          thursday: schedule.monday,
          friday: schedule.monday,
        },
      })
    )
  })

  it.each(['disabled', 'readOnly', 'monday-off'] as const)('отключает копирование: %s', (mode) => {
    render(
      <Form initialValue={{ schedule: mode === 'monday-off' ? { ...defaultSchedule, monday: null } : defaultSchedule }}>
        <Form.Field.Schedule
          name="schedule"
          days={['monday', 'tuesday']}
          disabled={mode === 'disabled'}
          readOnly={mode === 'readOnly'}
        />
      </Form>,
      { wrapper: TestWrapper },
    )
    expect(screen.getByRole('button', { name: 'Copy Monday to Tuesday' })).toBeDisabled()
  })

  it('без цели скрывает копирование и сохраняет приоритет явной подписи', () => {
    render(
      <FormI18nProvider locale="ru">
        <Form initialValue={{ schedule: defaultSchedule }}>
          <Form.Field.Schedule name="schedule" days={['monday', 'sunday']} />
          <Form.Field.Schedule name="schedule" days={['monday', 'tuesday']} />
          <Form.Field.Schedule name="schedule" days={['monday', 'tuesday']} copyToWeekdaysLabel="Скопировать" />
        </Form>
      </FormI18nProvider>,
      { wrapper: TestWrapper },
    )
    expect(screen.getByRole('button', { name: 'Копировать часы понедельника → Вторник' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Скопировать', exact: true })).toBeEnabled()
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  describe('rendering', () => {
    it('рендерит расписание на 7 дней', () => {
      render(
        <TestWrapper>
          <Form initialValue={{ schedule: defaultSchedule }} onSubmit={vi.fn()}>
            <Form.Field.Schedule name="schedule" />
          </Form>
        </TestWrapper>,
      )

      // Каждый день недели должен быть виден — используем getAllByText т.к. день встречается в нескольких элементах
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      for (const day of days) {
        const matches = screen.getAllByText(new RegExp(day, 'i'))
        expect(matches.length).toBeGreaterThanOrEqual(1)
      }
    })

    it('рендерит label', () => {
      render(
        <TestWrapper>
          <Form initialValue={{ schedule: defaultSchedule }} onSubmit={vi.fn()}>
            <Form.Field.Schedule name="schedule" label="Расписание работы" />
          </Form>
        </TestWrapper>,
      )

      expect(screen.getByText('Расписание работы')).toBeInTheDocument()
    })
  })
})
