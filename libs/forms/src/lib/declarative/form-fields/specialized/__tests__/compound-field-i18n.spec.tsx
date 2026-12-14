import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import type { TranslateFunction } from '@letar/forms-core/i18n'
import { FormI18nProvider } from '@letar/forms-react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createDocumentField, Form } from '../../../index'

function scope(children: ReactNode, locale?: string, t?: TranslateFunction) {
  return (
    <ChakraProvider value={defaultSystem}>
      {locale ? <FormI18nProvider locale={locale} t={t}>{children}</FormI18nProvider> : children}
    </ChakraProvider>
  )
}

const signature = (
  <Form initialValue={{ signature: '' }} onSubmit={vi.fn()}>
    <Form.Field.Signature name="signature" label="Custom signature" />
  </Form>
)

const cards = (
  <Form
    initialValue={{ card: { number: '', expiry: '', cvc: '' }, backup: { number: '', expiry: '', cvc: '' } }}
    onSubmit={vi.fn()}
  >
    <Form.Field.CreditCard name="card" label="Custom card" expiryPlaceholder="Custom expiry" />
    <Form.Field.CreditCard name="backup" label="Backup card" />
  </Form>
)

const documents = (
  <Form initialValue={{ inn: '7707083890' }} onSubmit={vi.fn()}>
    <Form.Document.INN name="inn" label="Custom taxpayer ID" />
  </Form>
)

describe('Локализация составных Chakra-полей', () => {
  it('не интерпретирует произвольную ошибку публичного валидатора как ключ перевода', () => {
    const Custom = createDocumentField({
      displayName: 'CustomDocument',
      mask: '999',
      placeholder: '123',
      icon: () => null,
      validate: (value) => value ? 'Ошибка приложения' : undefined,
    })
    render(scope(
      <Form initialValue={{ code: '123' }} onSubmit={vi.fn()}>
        <Custom name="code" />
      </Form>,
      'en',
    ))
    expect(screen.getByText('Ошибка приложения')).toBeVisible()
  })

  it('локализует русский режим подписи и сохраняет явные подписи', async () => {
    render(scope(signature, 'ru-RU'))
    expect(screen.getByText('Custom signature')).toBeVisible()
    expect(screen.getByLabelText('Область подписи')).toBeVisible()
    expect(screen.getByText('Рисовать')).toBeVisible()
    await userEvent.click(screen.getByRole('radio', { name: 'Ввести текст' }))
    expect(screen.getByPlaceholderText('Введите ваше имя...')).toBeVisible()
  })

  it('сохраняет английский режим подписи без провайдера и при en', () => {
    const view = render(scope(signature))
    expect(screen.getByLabelText('Signature pad')).toBeVisible()
    view.rerender(scope(signature, 'en'))
    expect(screen.getByText('Type')).toBeVisible()
    expect(screen.getByLabelText('Signature pad')).toBeVisible()
  })

  it('оставляет явные placeholder и clearLabel поверх перевода подписи', async () => {
    const t = vi.fn((key: string) => key === 'formSignature.ariaLabel' ? 'Custom canvas' : key)
    render(scope(
      <Form initialValue={{ signature: '' }} onSubmit={vi.fn()}>
        <Form.Field.Signature name="signature" placeholder="Custom placeholder" clearLabel="Custom clear" />
      </Form>,
      'ru',
      t,
    ))
    expect(screen.getByLabelText('Custom canvas')).toBeVisible()
    expect(screen.getByText('Custom placeholder')).toBeVisible()
    await userEvent.click(screen.getByRole('radio', { name: 'Ввести текст' }))
    fireEvent.change(screen.getByPlaceholderText('Введите ваше имя...'), { target: { value: 'Demo' } })
    expect(screen.getByRole('button', { name: 'Custom clear' })).toBeVisible()
  })

  it('локализует части и ошибки карты, не подменяя явные подписи', () => {
    const view = render(scope(cards, 'en-US'))
    expect(screen.getByRole('group', { name: 'Custom card' })).toBeVisible()
    const numbers = screen.getAllByRole('textbox', { name: 'Card number' })
    expect(numbers).toHaveLength(2)
    const inputs = screen.getAllByRole('textbox')
    const ids = inputs.map((input) => input.id)
    expect(ids).toHaveLength(6)
    expect(ids).not.toContain('')
    expect(new Set(ids).size).toBe(6)
    expect(screen.getByPlaceholderText('Custom expiry')).toHaveAccessibleName('Expiration date')
    const [number] = numbers
    fireEvent.change(number!, { target: { value: '12' } })
    fireEvent.blur(number!)
    expect(screen.getByText('Card number is too short')).toBeVisible()
    expect(number).toHaveAccessibleDescription('Card number is too short')
    view.rerender(scope(cards, 'ru-RU'))
    expect(screen.getAllByRole('textbox', { name: 'Номер карты' })).toHaveLength(2)
    expect(screen.getByText('Номер слишком короткий')).toBeVisible()
    expect(screen.getAllByRole('textbox').map((input) => input.id)).toEqual(ids)
  })

  it('показывает прежние подписи карты без провайдера', () => {
    render(scope(cards))
    expect(screen.getAllByRole('textbox', { name: 'Номер карты' })).toHaveLength(2)
    expect(screen.getByPlaceholderText('Custom expiry')).toHaveAccessibleName('Срок действия')
  })

  it('использует перевод карты из приложения и встроенные строки старого словаря', () => {
    const t = (key: string) => {
      if (key === 'formCreditCard.numberLabel') {
        return 'Account card number'
      }
      throw new Error('Unknown key')
    }
    render(scope(cards, 'en', t))
    expect(screen.getAllByRole('textbox', { name: 'Account card number' })).toHaveLength(2)
    expect(screen.getByPlaceholderText('Custom expiry')).toHaveAccessibleName('Expiration date')
  })

  it('локализует ошибку документа при смене локали и сохраняет явную подпись', () => {
    const view = render(scope(documents, 'en'))
    expect(screen.getByText('Invalid INN checksum')).toBeVisible()
    expect(screen.getByRole('textbox')).toHaveAccessibleName('Custom taxpayer ID')
    view.rerender(scope(documents, 'ru'))
    expect(screen.getByText('Неверная контрольная сумма ИНН')).toBeVisible()
  })

  it('оставляет прежнюю ошибку документа без провайдера и принимает переопределение', () => {
    const view = render(scope(documents))
    expect(screen.getByText('Неверная контрольная сумма ИНН')).toBeVisible()
    const t = (key: string) => key === 'formDocument.innChecksum' ? 'Custom checksum error' : key
    view.rerender(scope(documents, 'en', t))
    expect(screen.getByText('Custom checksum error')).toBeVisible()
  })
})
