import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { createForm, Form } from '../../'

const TestWrapper = ({ children }: { children: ReactNode }) => (
  <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>
)

describe('FieldCity', () => {
  describe('rendering', () => {
    it('рендерит input для города', () => {
      render(
        <TestWrapper>
          <Form initialValue={{ city: '' }} onSubmit={vi.fn()}>
            <Form.Field.City name="city" source="provider" />
          </Form>
        </TestWrapper>,
      )

      expect(screen.getByRole('textbox')).toBeInTheDocument()
    })

    it('рендерит label', () => {
      render(
        <TestWrapper>
          <Form initialValue={{ city: '' }} onSubmit={vi.fn()}>
            <Form.Field.City name="city" label="Город" source="provider" />
          </Form>
        </TestWrapper>,
      )

      expect(screen.getByText('Город')).toBeInTheDocument()
    })

    it('рендерит placeholder', () => {
      render(
        <TestWrapper>
          <Form initialValue={{ city: '' }} onSubmit={vi.fn()}>
            <Form.Field.City name="city" placeholder="Введите город" source="provider" />
          </Form>
        </TestWrapper>,
      )

      expect(screen.getByPlaceholderText('Введите город')).toBeInTheDocument()
    })
  })

  describe('выбор источника', () => {
    it('использует справочник, если публичный ключ недоступен в браузере', () => {
      // Vitest нужен process, поэтому воспроизводим ошибку только при чтении публичного ключа.
      const env = new Proxy(process.env, {
        get(target, key) {
          if (key === 'NEXT_PUBLIC_DADATA_API_KEY') {
            throw new ReferenceError('process is not defined')
          }
          return Reflect.get(target, key)
        },
      })
      vi.stubGlobal(
        'process',
        new Proxy(process, {
          get(target, key) {
            return key === 'env' ? env : Reflect.get(target, key)
          },
        }),
      )

      try {
        render(
          <TestWrapper>
            <Form initialValue={{ dictionary: '', automatic: '' }} onSubmit={vi.fn()}>
              <Form.Field.City name="dictionary" label="Справочник" source="dictionary" />
              <Form.Field.City name="automatic" label="Автоматический источник" />
            </Form>
          </TestWrapper>,
        )

        expect(screen.getByRole('combobox', { name: 'Справочник' })).toBeInTheDocument()
        expect(screen.getByRole('combobox', { name: 'Автоматический источник' })).toBeInTheDocument()
      } finally {
        vi.unstubAllGlobals()
      }
    })

    it('предпочитает явный провайдер провайдеру формы, токену и ключу окружения', async () => {
      const explicit = vi.fn(async () => [{ label: 'Казань', value: 'Казань' }])
      const context = vi.fn(async () => [])
      const AppForm = createForm({ addressProvider: { getSuggestions: context } })
      vi.stubEnv('NEXT_PUBLIC_DADATA_API_KEY', 'env-key')

      try {
        render(
          <TestWrapper>
            <AppForm initialValue={{ city: '' }} onSubmit={vi.fn()}>
              <AppForm.Field.City
                name="city"
                provider={{ getSuggestions: explicit }}
                token="field-token"
                debounceMs={0}
              />
            </AppForm>
          </TestWrapper>,
        )

        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Каз' } })
        await waitFor(() => expect(explicit).toHaveBeenCalledWith('Каз', expect.any(Object)))
        expect(context).not.toHaveBeenCalled()
      } finally {
        vi.unstubAllEnvs()
      }
    })
  })

  describe('states', () => {
    it('disabled', () => {
      render(
        <TestWrapper>
          <Form initialValue={{ city: '' }} onSubmit={vi.fn()}>
            <Form.Field.City name="city" disabled source="provider" />
          </Form>
        </TestWrapper>,
      )

      expect(screen.getByRole('textbox')).toBeDisabled()
    })
  })
})
