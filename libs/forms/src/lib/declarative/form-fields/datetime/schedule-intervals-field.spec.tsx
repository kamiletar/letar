import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FormI18nProvider } from '../../../i18n'
import { createForm } from '../../create-form'
import { readWeeklySchedule } from './schedule-intervals'
import { ScheduleIntervalsField } from './schedule-intervals-field'

const Form = createForm({ extraFields: { ScheduleIntervals: ScheduleIntervalsField } })

const legacySchedule = {
  monday: { open: '01:00', close: '03:00' },
  wednesday: { open: '13:00', close: '14:00' },
  friday: null,
  sunday: { open: '22:00', close: '23:00' },
}

describe('ScheduleIntervalsField', () => {
  it('читает старый формат и отправляет его без изменений до первого редактирования', async () => {
    const submit = vi.fn()
    render(
      <ChakraProvider value={defaultSystem}>
        <Form initialValue={{ hours: legacySchedule }} onSubmit={submit}>
          <Form.Field.ScheduleIntervals name="hours" label="Hours" days={['monday', 'tuesday', 'saturday']} />
          <Form.Button.Submit>Save</Form.Button.Submit>
        </Form>
      </ChakraProvider>,
    )
    expect(screen.getByLabelText('Hours, Monday, interval 1, start')).toHaveValue('01:00')
    expect(screen.getByLabelText('Hours, Saturday, day mode')).toHaveValue('off')
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(submit.mock.calls[0]?.[0]).toEqual({ hours: legacySchedule }))

    fireEvent.click(screen.getByRole('button', { name: 'Copy Monday to visible weekdays' }))
    fireEvent.change(screen.getByLabelText('Hours, Saturday, day mode'), { target: { value: 'all-day' } })
    fireEvent.click(screen.getByText('Save'))
    const migrated = readWeeklySchedule(legacySchedule)
    expect(migrated.ok).toBe(true)
    if (!migrated.ok) {
      return
    }
    await waitFor(() =>
      expect(submit.mock.calls[1]?.[0]).toEqual({
        hours: {
          ...migrated.value,
          tuesday: migrated.value.monday,
          saturday: { kind: 'all-day' },
        },
      })
    )
  })

  it('связывает конфликт на границе недели с обоими интервалами и локализует имена', async () => {
    const submit = vi.fn()
    const example = (locale: string) => (
      <ChakraProvider value={defaultSystem}>
        <FormI18nProvider locale={locale}>
          <Form initialValue={{ hours: legacySchedule, other: legacySchedule }} onSubmit={submit}>
            <Form.Field.ScheduleIntervals
              name="hours"
              label="Hours"
              helperText="Main office"
              days={['monday', 'sunday']}
            />
            <Form.Field.ScheduleIntervals name="other" label="Other" days={['monday']} />
            <Form.Button.Submit>Save</Form.Button.Submit>
          </Form>
        </FormI18nProvider>
      </ChakraProvider>
    )
    const { rerender } = render(example('en'))
    const monday = screen.getByLabelText('Hours, Monday, interval 1, start')
    const sunday = screen.getByLabelText('Hours, Sunday, interval 1, end')
    const ids = screen.getAllByLabelText(/interval 1, (start|end)$/).map((input) => input.id)
    expect(ids.every(Boolean)).toBe(true)
    expect(new Set(ids).size).toBe(ids.length)
    expect(sunday).toHaveAttribute('step', '60')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Hours, Sunday, interval 1, ends next day' }))
    fireEvent.change(sunday, { target: { value: '02:00' } })
    const conflict = /Monday, interval 1 overlaps Sunday, interval 1/
    expect(monday).toHaveAccessibleDescription(expect.stringMatching(conflict))
    expect(sunday).toHaveAccessibleDescription(expect.stringMatching(conflict))
    expect(monday).toHaveAttribute('aria-invalid', 'true')
    expect(sunday).toHaveAttribute('aria-invalid', 'true')
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(screen.getAllByText(conflict).length).toBeGreaterThan(0))
    expect(submit).not.toHaveBeenCalled()

    rerender(example('ru'))
    expect(screen.getByLabelText('Hours, Понедельник, интервал 1, начало').id).toBe(monday.id)
    expect(screen.getByLabelText('Hours, Воскресенье, интервал 1, конец'))
      .toHaveAccessibleDescription(
        expect.stringMatching(/Понедельник, интервал 1 пересекается с Воскресенье, интервал 1/),
      )
  })

  it('удаляет второй интервал с клавиатуры и возвращает фокус к началу предыдущего', async () => {
    const user = userEvent.setup()
    render(
      <ChakraProvider value={defaultSystem}>
        <Form initialValue={{ hours: legacySchedule }}>
          <Form.Field.ScheduleIntervals name="hours" label="Hours" days={['monday']} />
        </Form>
      </ChakraProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Hours, Monday, add interval' }))
    const remove = screen.getByRole('button', { name: 'Hours, Monday, interval 2, remove' })
    remove.focus()
    await user.keyboard('{Enter}')
    expect(remove).not.toBeInTheDocument()
    expect(screen.getByLabelText('Hours, Monday, interval 1, start')).toHaveFocus()
  })
})
