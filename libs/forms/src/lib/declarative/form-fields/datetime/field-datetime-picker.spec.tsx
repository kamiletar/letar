import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod/v4'

import { FormI18nProvider } from '../../../i18n'
import { Form, useDeclarativeForm } from '../../'

const TestWrapper = ({ children }: { children: ReactNode }) => (
  <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>
)

describe('FieldDateTimePicker', () => {
  it.each(['14:30', '00:00'])('сохраняет %s до выбора даты и передаёт только полный ISO', async (value) => {
    const submit = vi.fn()
    const { container } = render(
      <Form initialValue={{ event: '' }} onSubmit={submit}>
        <Form.Field.DateTimePicker name="event" />
        <Form.Button.Submit>Сохранить</Form.Button.Submit>
      </Form>,
      { wrapper: TestWrapper },
    )
    const [date, time] = container.querySelectorAll('input')
    fireEvent.change(time, { target: { value } })
    fireEvent.blur(time)
    expect(time).toHaveValue(value)
    expect(date).toHaveValue('')
    fireEvent.change(date, { target: { value: '2026-12-14' } })
    fireEvent.click(screen.getByText('Сохранить'))
    await waitFor(() => expect(submit.mock.calls[0]?.[0]).toEqual({ event: '2026-12-14T' + value + ':00' }))
  })

  it('изолирует черновик и сбрасывает его при очистке, reset и внешней замене', () => {
    const read = vi.fn()
    function Controls() {
      const { form } = useDeclarativeForm()
      return (
        <>
          <button type="button" onClick={() => read(form.getFieldValue('a'))}>Прочитать</button>
          <button type="button" onClick={() => form.setFieldValue('a', '2026-12-15T10:15:00')}>Заменить</button>
        </>
      )
    }
    const { container } = render(
      <Form initialValue={{ a: '', b: '' }} onSubmit={vi.fn()}>
        <Form.Field.DateTimePicker name="a" />
        <Form.Field.DateTimePicker name="b" />
        <Controls />
        <Form.Button.Reset>Сбросить</Form.Button.Reset>
      </Form>,
      { wrapper: TestWrapper },
    )
    const [date, time, , otherTime] = container.querySelectorAll('input')
    const change = (input: HTMLInputElement, value: string) => fireEvent.change(input, { target: { value } })
    change(time, '14:30')
    fireEvent.click(screen.getByText('Прочитать'))
    expect(read.mock.calls[0][0]).toBeFalsy()
    expect(otherTime).toHaveValue('')
    change(otherTime, '00:00')
    expect(time).toHaveValue('14:30')
    change(time, '')
    change(date, '2026-12-14')
    fireEvent.click(screen.getByText('Прочитать'))
    expect(read).toHaveBeenLastCalledWith('2026-12-14')
    change(date, '')
    change(time, '12:30')
    fireEvent.click(screen.getByText('Заменить'))
    expect(time).toHaveValue('10:15')
    change(date, '')
    expect(time).toHaveValue('')
    expect(otherTime).toHaveValue('00:00')
    change(time, '13:15')
    fireEvent.click(screen.getByText('Сбросить'))
    expect(time).toHaveValue('')
    expect(otherTime).toHaveValue('')
    change(date, '2026-12-14')
    expect(time).toHaveValue('')
  })

  describe('рендеринг', () => {
    it('рендерит поле даты и времени', () => {
      render(
        <Form initialValue={{ event: '' }} onSubmit={vi.fn()}>
          <Form.Field.DateTimePicker name="event" label="Дата события" />
        </Form>,
        { wrapper: TestWrapper },
      )

      expect(screen.getByText('Дата события')).toBeInTheDocument()
    })

    it('рендерит два input (дата и время)', () => {
      const { container } = render(
        <Form initialValue={{ event: '' }} onSubmit={vi.fn()}>
          <Form.Field.DateTimePicker name="event" />
        </Form>,
        { wrapper: TestWrapper },
      )

      const inputs = container.querySelectorAll('input')
      expect(inputs.length).toBeGreaterThanOrEqual(2)
    })

    it('различает обе части каждого поля по доступному имени и сохраняет их id при обновлении', () => {
      const renderFields = (helperText: string) => (
        <FormI18nProvider locale="ru">
          <Form initialValue={{ start: '', end: '' }} onSubmit={vi.fn()}>
            <Form.Field.DateTimePicker name="start" label="Начало" helperText={helperText} />
            <Form.Field.DateTimePicker name="end" label="Конец" helperText="Укажите конец" />
          </Form>
        </FormI18nProvider>
      )
      const { container, rerender } = render(renderFields('Укажите начало'), { wrapper: TestWrapper })
      const inputs = [...container.querySelectorAll('input[type="date"], input[type="time"]')]
      const ids = inputs.map((input) => input.id)

      expect(inputs).toHaveLength(4)
      expect(ids).not.toContain('')
      expect(new Set(ids).size).toBe(4)
      expect(inputs[0]).toHaveAccessibleName('Начало Дата')
      expect(inputs[1]).toHaveAccessibleName('Начало Время')
      expect(inputs[2]).toHaveAccessibleName('Конец Дата')
      expect(inputs[3]).toHaveAccessibleName('Конец Время')
      expect(inputs[0]).toHaveAccessibleDescription('Укажите начало')
      expect(inputs[1]).toHaveAccessibleDescription('Укажите начало')
      expect(inputs[2]).toHaveAccessibleDescription('Укажите конец')
      expect(inputs[3]).toHaveAccessibleDescription('Укажите конец')

      rerender(renderFields('Уточните начало'))

      expect([...container.querySelectorAll('input[type="date"], input[type="time"]')].map((input) => input.id))
        .toEqual(ids)
      expect(inputs[1]).toHaveAccessibleDescription('Уточните начало')
    })
  })

  describe('состояния', () => {
    it('рендерит в disabled состоянии', () => {
      const { container } = render(
        <Form initialValue={{ event: '' }} onSubmit={vi.fn()}>
          <Form.Field.DateTimePicker name="event" disabled />
        </Form>,
        { wrapper: TestWrapper },
      )

      const inputs = container.querySelectorAll('input')
      for (const input of inputs) {
        expect(input).toBeDisabled()
      }
    })

    it('рендерит helperText', () => {
      render(
        <Form initialValue={{ event: '' }} onSubmit={vi.fn()}>
          <Form.Field.DateTimePicker name="event" helperText="Выберите дату и время" />
        </Form>,
        { wrapper: TestWrapper },
      )

      expect(screen.getByText('Выберите дату и время')).toBeInTheDocument()
    })

    it('передаёт ISO-значение и связывает ошибку валидации с обеими частями', async () => {
      const onSubmit = vi.fn()
      const { container } = render(
        <Form
          schema={z.object({ event: z.string().min(11, 'Укажите дату и время') })}
          initialValue={{ event: '' }}
          onSubmit={onSubmit}
        >
          <Form.Field.DateTimePicker name="event" label="Событие" helperText="Выберите дату и время" />
          <Form.Button.Submit>Сохранить</Form.Button.Submit>
        </Form>,
        { wrapper: TestWrapper },
      )
      const [date, time] = container.querySelectorAll('input[type="date"], input[type="time"]')

      fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))

      await waitFor(() => {
        expect(date).toHaveAccessibleDescription('Укажите дату и время')
        expect(time).toHaveAccessibleDescription('Укажите дату и время')
      })

      fireEvent.change(date, { target: { value: '2026-12-03' } })
      fireEvent.change(time, { target: { value: '14:30' } })
      fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))

      await waitFor(() => expect(onSubmit.mock.calls[0]?.[0]).toEqual({ event: '2026-12-03T14:30:00' }))
    })
  })
})
