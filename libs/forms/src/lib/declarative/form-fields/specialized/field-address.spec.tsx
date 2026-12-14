import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { Form, useDeclarativeForm } from '../../'
import type { AddressSuggestion } from './providers'

const TestWrapper = ({ children }: { children: ReactNode }) => (
  <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>
)

describe('FieldAddress', () => {
  const suggestion = { label: 'Дом А', value: 'Дом А', data: { id: 'a' } }
  const enter = (value: string) => fireEvent.change(screen.getByRole('textbox'), { target: { value } })

  it.each([true, false])('после выбора отправляет ручную правку и очистку, valueOnly=%s', async (valueOnly) => {
    const submit = vi.fn()
    const provider = { getSuggestions: vi.fn().mockResolvedValue([suggestion]) }
    render(
      <Form initialValue={{ address: valueOnly ? '' : { value: '' } }} onSubmit={submit}>
        <Form.Field.Address name="address" valueOnly={valueOnly} provider={provider} debounceMs={0} />
        <Form.Button.Submit>Отправить</Form.Button.Submit>
      </Form>,
      { wrapper: TestWrapper },
    )
    const input = screen.getByRole('textbox')
    enter('Дом')
    await screen.findByText('Дом А')
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(input).toHaveValue('Дом А')
    const send = () => fireEvent.click(screen.getByText('Отправить'))
    send()
    await waitFor(() =>
      expect(submit.mock.calls[0]?.[0]).toEqual({
        address: valueOnly ? 'Дом А' : { value: 'Дом А', data: { id: 'a' } },
      })
    )
    enter('Дом Б')
    send()
    await waitFor(() =>
      expect(submit.mock.calls[1]?.[0]).toEqual({ address: valueOnly ? 'Дом Б' : { value: 'Дом Б' } })
    )
    enter('')
    send()
    await waitFor(() => expect(submit.mock.calls[2]?.[0]).toEqual({ address: valueOnly ? '' : { value: '' } }))
  })

  it.each(['короткий ввод', 'очистка', 'Escape', 'Tab', 'reset'])('отменяет запоздалый ответ: %s', async (action) => {
    const pending = Promise.withResolvers<AddressSuggestion[]>()
    const provider = { getSuggestions: vi.fn().mockReturnValue(pending.promise) }
    function Reset() {
      const { form } = useDeclarativeForm()
      return <button type="button" onClick={() => form.reset({ address: 'Дом В' })}>Сбросить</button>
    }
    render(
      <Form initialValue={{ address: '' }} onSubmit={vi.fn()}>
        <Form.Field.Address name="address" valueOnly provider={provider} debounceMs={0} />
        <Reset />
      </Form>,
      { wrapper: TestWrapper },
    )
    const input = screen.getByRole('textbox')
    enter('Длинный запрос')
    await waitFor(() => expect(provider.getSuggestions).toHaveBeenCalledTimes(1))
    if (action === 'reset') {
      fireEvent.click(screen.getByText('Сбросить'))
      expect(input).toHaveValue('Дом В')
    } else if (action === 'короткий ввод' || action === 'очистка') {
      enter(action === 'очистка' ? '' : 'Д')
    } else {
      fireEvent.keyDown(input, { key: action })
    }
    await act(async () => pending.resolve([suggestion]))
    expect(screen.queryByText('Дом А')).toBeNull()
    expect(provider.getSuggestions).toHaveBeenCalledTimes(1)
  })

  describe('rendering', () => {
    it('рендерит input для адреса', () => {
      render(
        <TestWrapper>
          <Form initialValue={{ address: '' }} onSubmit={vi.fn()}>
            <Form.Field.Address name="address" />
          </Form>
        </TestWrapper>,
      )

      expect(screen.getByRole('textbox')).toBeInTheDocument()
    })

    it('рендерит label', () => {
      render(
        <TestWrapper>
          <Form initialValue={{ address: '' }} onSubmit={vi.fn()}>
            <Form.Field.Address name="address" label="Адрес" />
          </Form>
        </TestWrapper>,
      )

      expect(screen.getByText('Адрес')).toBeInTheDocument()
    })

    it('рендерит placeholder', () => {
      render(
        <TestWrapper>
          <Form initialValue={{ address: '' }} onSubmit={vi.fn()}>
            <Form.Field.Address name="address" placeholder="Начните ввод адреса..." />
          </Form>
        </TestWrapper>,
      )

      expect(screen.getByPlaceholderText('Начните ввод адреса...')).toBeInTheDocument()
    })
  })

  describe('states', () => {
    it('disabled', () => {
      render(
        <TestWrapper>
          <Form initialValue={{ address: '' }} onSubmit={vi.fn()}>
            <Form.Field.Address name="address" disabled />
          </Form>
        </TestWrapper>,
      )

      expect(screen.getByRole('textbox')).toBeDisabled()
    })
  })
})
