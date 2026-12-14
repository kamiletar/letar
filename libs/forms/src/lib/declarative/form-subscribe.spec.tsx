import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Form } from './'
import { FormReadOnlyView } from './form-readonly-view'

// Обёртка для тестов с Chakra UI
const TestWrapper = ({ children }: { children: ReactNode }) => (
  <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>
)

// Регрессионный тест на баг из коммита 207e25b7: Form.Subscribe читал TanStack
// useFormContext() (createFormHookContexts), который устанавливается только
// form.AppForm, а декларативный <Form> его не рендерит — падение на первом же
// рендере внутри настоящего <Form>.
describe('Form.Subscribe (внутри декларативного <Form>)', () => {
  it('передаёт в визитку и форматтер только разрешённые значения одной строки', async () => {
    const user = userEvent.setup()
    const submit = vi.fn()
    const format = vi.fn((value: unknown) => String(value))
    const formatNote = vi.fn((value: unknown) => String(value))
    const disallowed = 'вложенный-маркер-получателя'
    const initial = {
      rows: [
        { name: 'Мария', method: 'pickup', count: 0, note: '', privateData: { marker: disallowed } },
        { name: 'Другой получатель', method: 'delivery', count: 9, note: 'Другое значение' },
      ],
      showNote: true,
    }

    render(
      <Form initialValue={initial} onSubmit={submit}>
        <Form.Field.String name="rows[0].name" label="Имя" />
        <Form.Field.Checkbox name="showNote" label="Показать заметку" />
        <Form.Subscribe>
          {(values) => {
            const { rows, showNote } = values as typeof initial
            const row = rows[0]
            const data = {
              name: row.name,
              method: row.method === 'pickup' ? 'Самовывоз' : 'Доставка',
              count: row.count,
              ...(showNote ? { note: row.note || 'Не указано' } : {}),
            }
            return (
              <FormReadOnlyView
                data={data}
                formatters={{ name: format, method: format, count: format, note: formatNote, privateData: format }}
              />
            )
          }}
        </Form.Subscribe>
      </Form>,
      { wrapper: TestWrapper },
    )
    expect(screen.getByText('Самовывоз')).toBeVisible()
    expect(screen.getByText('0')).toBeVisible()
    expect(screen.getByText('Не указано')).toBeVisible()
    const field = screen.getByRole('textbox', { name: 'Имя' })
    await user.clear(field)
    await user.type(field, 'Анна')
    expect(screen.getByText('Анна')).toBeVisible()
    format.mockClear()
    await user.click(screen.getByRole('checkbox', { name: 'Показать заметку' }))
    expect(screen.queryByText('Не указано')).toBeNull()
    expect(screen.queryByText(disallowed)).toBeNull()
    expect(screen.queryByText('Другой получатель')).toBeNull()
    expect(format.mock.calls.flat()).toEqual(expect.arrayContaining(['Анна', 'Самовывоз', 0]))
    expect(format.mock.calls.flat().every((value) => value === 'Анна' || value === 'Самовывоз' || value === 0)).toBe(
      true,
    )
    formatNote.mockClear()
    await user.type(field, '!')
    expect(screen.getByText('Анна!')).toBeVisible()
    expect(formatNote).not.toHaveBeenCalled()
    expect(submit).not.toHaveBeenCalled()
  })

  it('рендерится без throw и показывает текущее значение поля', () => {
    render(
      <TestWrapper>
        <Form initialValue={{ name: 'старт' }} onSubmit={vi.fn()}>
          <Form.Field.String name="name" label="Имя" />
          <Form.Subscribe>{(values) => <div data-testid="preview">{String(values.name)}</div>}</Form.Subscribe>
        </Form>
      </TestWrapper>,
    )

    expect(screen.getByTestId('preview')).toHaveTextContent('старт')
  })

  it('реагирует на изменение значения поля (без debounce)', async () => {
    const user = userEvent.setup()

    render(
      <TestWrapper>
        <Form initialValue={{ name: '' }} onSubmit={vi.fn()}>
          <Form.Field.String name="name" label="Имя" />
          <Form.Subscribe>{(values) => <div data-testid="preview">{String(values.name)}</div>}</Form.Subscribe>
        </Form>
      </TestWrapper>,
    )

    await user.type(screen.getByLabelText('Имя'), 'Ками')

    await waitFor(() => {
      expect(screen.getByTestId('preview')).toHaveTextContent('Ками')
    })
  })

  it('передаёт состояние isDirty/isSubmitting вторым аргументом', async () => {
    const user = userEvent.setup()

    render(
      <TestWrapper>
        <Form initialValue={{ name: '' }} onSubmit={vi.fn()}>
          <Form.Field.String name="name" label="Имя" />
          <Form.Subscribe>
            {(_values, state) => <div data-testid="dirty">{state.isDirty ? 'dirty' : 'clean'}</div>}
          </Form.Subscribe>
        </Form>
      </TestWrapper>,
    )

    expect(screen.getByTestId('dirty')).toHaveTextContent('clean')

    await user.type(screen.getByLabelText('Имя'), 'x')

    await waitFor(() => {
      expect(screen.getByTestId('dirty')).toHaveTextContent('dirty')
    })
  })

  it('с debounce откладывает обновление до истечения задержки', async () => {
    const user = userEvent.setup()

    render(
      <TestWrapper>
        <Form initialValue={{ search: '' }} onSubmit={vi.fn()}>
          <Form.Field.String name="search" label="Поиск" />
          <Form.Subscribe debounce={50}>
            {(values) => <div data-testid="preview">{String(values.search)}</div>}
          </Form.Subscribe>
        </Form>
      </TestWrapper>,
    )

    await user.type(screen.getByLabelText('Поиск'), 'обои')

    await waitFor(
      () => {
        expect(screen.getByTestId('preview')).toHaveTextContent('обои')
      },
      { timeout: 1000 },
    )
  })
})
