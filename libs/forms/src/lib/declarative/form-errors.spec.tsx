import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { FormI18nProvider } from '@letar/forms-react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { createElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod/v4'
import { DeclarativeFormContext } from './form-context'
import { FormErrors } from './form-errors'
import type { DeclarativeFormContextValue } from './types'

// Обёртка для тестов с Chakra UI
const TestWrapper = ({ children }: { children: ReactNode }) => (
  <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>
)

// Создаём мок контекста формы с Subscribe
// Subscribe в реальном компоненте получает selector и передаёт результат в children
function createMockFormContext(
  errors: unknown[] = [],
  submissionAttempts = 1,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  schema?: any,
): DeclarativeFormContextValue {
  return {
    form: {
      Subscribe: ({
        children,
        selector,
      }: {
        children: (state: { errors: unknown[]; submissionAttempts: number }) => ReactNode
        selector?: (state: { errors: unknown[]; submissionAttempts: number }) => {
          errors: unknown[]
          submissionAttempts: number
        }
      }) => {
        const state = { errors, submissionAttempts }
        const selected = selector ? selector(state) : state
        return createElement('div', null, children(selected))
      },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any,
    apiState: undefined,
    schema,
  }
}

// Обёртка с контекстом формы
function createContextWrapper(context: DeclarativeFormContextValue) {
  return ({ children }: { children: ReactNode }) =>
    createElement(TestWrapper, null, createElement(DeclarativeFormContext.Provider, { value: context }, children))
}

describe('FormErrors', () => {
  it('передаёт разные пути одноимённых ошибок и не создаёт кнопку для общей ошибки', async () => {
    const user = userEvent.setup()
    const visited = vi.fn()
    const context = createMockFormContext([
      'Общая ошибка',
      { 'rows[0].email': [{ message: 'Заполните поле' }], 'rows[1].email': [{ message: 'Заполните поле' }] },
    ])
    render(
      <FormErrors
        resolveFieldNavigation={(path) => () => {
          visited(path)
          return true
        }}
      />,
      { wrapper: createContextWrapper(context) },
    )
    expect(screen.getByText('Общая ошибка')).toBeVisible()
    const [first, second] = screen.getAllByRole('button', { name: 'Go to field' })
    expect(first).toHaveAttribute('type', 'button')
    first.focus()
    await user.keyboard('{Enter}')
    fireEvent.click(second)
    expect(visited.mock.calls).toEqual([['rows[0].email'], ['rows[1].email']])
  })

  it('оставляет фокус в сводке и сообщает об исчезнувшем поле', async () => {
    const wrapper = createContextWrapper(createMockFormContext([{ email: [{ message: 'Required' }] }]))
    render(
      <FormI18nProvider locale="ru">
        <FormErrors resolveFieldNavigation={() => async () => false} />
      </FormI18nProvider>,
      { wrapper },
    )
    const action = screen.getByRole('button', { name: 'Перейти к полю' })
    action.focus()
    fireEvent.click(action)
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Поле больше недоступно'))
    expect(action).toHaveFocus()
  })

  describe('rendering', () => {
    it('не рендерит ничего когда нет ошибок', () => {
      const context = createMockFormContext([])
      const wrapper = createContextWrapper(context)

      const { container } = render(<FormErrors />, { wrapper })

      // Alert не должен появиться
      expect(container.querySelector('[data-status="error"]')).not.toBeInTheDocument()
    })

    it('рендерит Alert при наличии ошибок', () => {
      const context = createMockFormContext([{ email: [{ message: 'Некорректный email' }] }])
      const wrapper = createContextWrapper(context)

      render(<FormErrors />, { wrapper })

      expect(screen.getByText(/Некорректный email/)).toBeInTheDocument()
    })

    it('показывает заголовок по умолчанию', () => {
      const context = createMockFormContext([{ name: [{ message: 'Required' }] }])
      const wrapper = createContextWrapper(context)

      render(<FormErrors />, { wrapper })

      expect(screen.getByText('Please fix the following errors:')).toBeInTheDocument()
    })

    it('показывает кастомный заголовок', () => {
      const context = createMockFormContext([{ name: [{ message: 'Required' }] }])
      const wrapper = createContextWrapper(context)

      render(<FormErrors title="Пожалуйста, исправьте ошибки:" />, { wrapper })

      expect(screen.getByText('Пожалуйста, исправьте ошибки:')).toBeInTheDocument()
    })

    it('показывает локализованный заголовок по умолчанию из FormI18nProvider (ru)', () => {
      const context = createMockFormContext([{ name: [{ message: 'Required' }] }])
      const contextWrapper = createContextWrapper(context)
      const wrapper = ({ children }: { children: ReactNode }) =>
        createElement(
          FormI18nProvider,
          { locale: 'ru' },
          createElement(contextWrapper, null, children),
        )

      render(<FormErrors />, { wrapper })

      expect(screen.getByText('Пожалуйста, исправьте следующие ошибки:')).toBeInTheDocument()
    })

    it('явный title-проп побеждает локализованный дефолт из FormI18nProvider', () => {
      const context = createMockFormContext([{ name: [{ message: 'Required' }] }])
      const contextWrapper = createContextWrapper(context)
      const wrapper = ({ children }: { children: ReactNode }) =>
        createElement(
          FormI18nProvider,
          { locale: 'ru' },
          createElement(contextWrapper, null, children),
        )

      render(<FormErrors title="Custom title" />, { wrapper })

      expect(screen.getByText('Custom title')).toBeInTheDocument()
    })
  })

  describe('error extraction', () => {
    it('без схемы в контексте показывает только текст ошибки, без сырого ключа поля', () => {
      const context = createMockFormContext([
        {
          email: [{ message: 'Некорректный email' }],
          password: [{ message: 'Минимум 8 символов' }],
        },
      ])
      const wrapper = createContextWrapper(context)

      render(<FormErrors />, { wrapper })

      expect(screen.getByText('Некорректный email')).toBeInTheDocument()
      expect(screen.getByText('Минимум 8 символов')).toBeInTheDocument()
      expect(screen.queryByText(/email:/)).not.toBeInTheDocument()
      expect(screen.queryByText(/password:/)).not.toBeInTheDocument()
    })

    it('со схемой резолвит подпись поля из .meta({ ui: { title } }) вместо сырого ключа', () => {
      const schema = z.object({
        email: z.string().meta({ ui: { title: 'Email' } }),
        password: z.string(),
      })
      const context = createMockFormContext(
        [
          {
            email: [{ message: 'Некорректный email' }],
            password: [{ message: 'Минимум 8 символов' }],
          },
        ],
        1,
        schema,
      )
      const wrapper = createContextWrapper(context)

      render(<FormErrors />, { wrapper })

      // У email есть подпись в схеме — показываем её
      expect(screen.getByText('Email: Некорректный email')).toBeInTheDocument()
      // У password подписи нет — только текст ошибки, без сырого ключа "password"
      expect(screen.getByText('Минимум 8 символов')).toBeInTheDocument()
      expect(screen.queryByText(/password:/)).not.toBeInTheDocument()
    })

    it('извлекает строковые ошибки', () => {
      const context = createMockFormContext(['Общая ошибка формы'])
      const wrapper = createContextWrapper(context)

      render(<FormErrors />, { wrapper })

      expect(screen.getByText('Общая ошибка формы')).toBeInTheDocument()
    })

    it('игнорирует null/undefined ошибки', () => {
      const context = createMockFormContext([null, undefined, { name: [{ message: 'Valid error' }] }])
      const wrapper = createContextWrapper(context)

      render(<FormErrors />, { wrapper })

      expect(screen.getByText(/Valid error/)).toBeInTheDocument()
    })

    it('игнорирует пустые строки', () => {
      const context = createMockFormContext(['', '   ', 'Valid error'])
      const wrapper = createContextWrapper(context)

      render(<FormErrors />, { wrapper })

      // Должен быть только один li элемент
      const listItems = screen.getAllByRole('listitem')
      expect(listItems.length).toBe(1)
      expect(screen.getByText('Valid error')).toBeInTheDocument()
    })
  })

  describe('server error', () => {
    it('показывает ошибку сервера', () => {
      const context: DeclarativeFormContextValue = {
        form: {
          Subscribe: ({
            children,
            selector,
          }: {
            children: (state: { errors: unknown[]; submissionAttempts: number }) => ReactNode
            selector?: (state: { errors: unknown[]; submissionAttempts: number }) => {
              errors: unknown[]
              submissionAttempts: number
            }
          }) => {
            const state = { errors: [] as unknown[], submissionAttempts: 1 }
            const selected = selector ? selector(state) : state
            return createElement('div', null, children(selected))
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any,
        apiState: {
          mutationError: { message: 'Server error occurred' },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any,
      }
      const wrapper = createContextWrapper(context)

      render(<FormErrors />, { wrapper })

      expect(screen.getByText('Server error occurred')).toBeInTheDocument()
    })

    it('показывает ошибку сервера вместе с ошибками валидации', () => {
      const context: DeclarativeFormContextValue = {
        form: {
          Subscribe: ({
            children,
            selector,
          }: {
            children: (state: { errors: unknown[]; submissionAttempts: number }) => ReactNode
            selector?: (state: { errors: unknown[]; submissionAttempts: number }) => {
              errors: unknown[]
              submissionAttempts: number
            }
          }) => {
            const state = { errors: [{ email: [{ message: 'Invalid email' }] }] as unknown[], submissionAttempts: 1 }
            const selected = selector ? selector(state) : state
            return createElement('div', null, children(selected))
          },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any,
        apiState: {
          mutationError: { message: 'Server unavailable' },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any,
      }
      const wrapper = createContextWrapper(context)

      render(<FormErrors />, { wrapper })

      expect(screen.getByText('Server unavailable')).toBeInTheDocument()
      expect(screen.getByText(/Invalid email/)).toBeInTheDocument()
    })
  })
})
