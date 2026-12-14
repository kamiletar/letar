import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Form } from '../..'
import type { BankDetailsProps, BankLookupResult } from './bank-details'

const bank = { bankName: 'Тестовый банк', corrAccount: '30101810400000000225' }
const bik = '044525225'
const account = '40817810700000000001'
const input = (label: string) => screen.getByRole('textbox', { name: label })
const fill = (label: string, value: string) => fireEvent.change(input(label), { target: { value } })
function setup(
  resolveBank?: BankDetailsProps['resolveBank'],
  recipientType: BankDetailsProps['recipientType'] = 'individual',
  banks?: BankDetailsProps['banks'],
) {
  const submit = vi.fn()
  render(
    <ChakraProvider value={defaultSystem}>
      <Form initialValue={{ payment: {} }} onSubmit={submit}>
        <Form.Document.BankDetails
          name="payment"
          banks={banks}
          recipientType={recipientType}
          resolveBank={resolveBank}
        />
        <button type="submit">Отправить</button>
        <Form.Button.Reset>Сбросить</Form.Button.Reset>
      </Form>
    </ChakraProvider>,
  )
  return submit
}
describe('Банковские реквизиты', () => {
  it('сохраняет ручные данные при вводе БИК последним', async () => {
    const resolve = vi.fn(() => bank)
    setup(resolve)
    fill('Название банка', 'Вручную')
    fill('Корреспондентский счёт', bank.corrAccount)
    await act(async () => {
      fill('БИК банка', bik)
    })
    expect(input('Название банка')).toHaveValue('Вручную')
    expect(input('Корреспондентский счёт')).toHaveValue(bank.corrAccount)
    expect(resolve).not.toHaveBeenCalled()
  })
  it('не применяет ответ после смены БИК', async () => {
    const pending = Promise.withResolvers<BankLookupResult>()
    setup(() => pending.promise)
    fill('БИК банка', bik)
    fill('БИК банка', '04')
    await act(async () => pending.resolve(bank))
    expect(input('Название банка')).toHaveValue('')
  })
  it('не отправляет пустую форму', async () => {
    const submit = setup()
    fireEvent.click(screen.getByText('Отправить'))
    await waitFor(() => expect(screen.getAllByText('Заполните поле')).toHaveLength(5))
    expect(submit).not.toHaveBeenCalled()
  })
  it('показывает точное название перед филиалами и ищет по названию вместе с городом', () => {
    const branches = Array.from(
      { length: 10 },
      (_, i) => ({ ...bank, bik, bankName: 'Филиал ' + i + ' Тестовый банк', branch: 'Самара' }),
    )
    setup(undefined, 'individual', [...branches, { ...bank, bik, branch: 'Москва' }])
    const search = screen.getByRole('searchbox')
    fireEvent.change(search, { target: { value: 'Тестовый банк' } })
    expect(screen.getAllByRole('button', { name: /Тестовый банк/ })[0]).toHaveTextContent('Москва')
    fireEvent.change(search, { target: { value: 'МОСКВА тестовый' } })
    expect(screen.getByRole('button', { name: /Тестовый банк/ })).toHaveTextContent('Москва')
  })
  it.each(['тестовый', 'Север', '04452', '00000225'])(
    'находит банк по запросу %s только после выбора',
    async (query) => {
      setup(undefined, 'individual', [{ ...bank, bik, branch: 'Север' }])
      fireEvent.change(screen.getByRole('searchbox'), { target: { value: query } })
      expect(input('БИК банка')).toHaveValue('')
      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: /Север/ }))
      })
      expect(input('БИК банка')).toHaveValue(bik)
      expect(input('Корреспондентский счёт')).toHaveValue(bank.corrAccount)
    },
  )
  it('передаёт в поиск только БИК и сигнал, сохраняет вложенный объект без обязательного ИНН физлица', async () => {
    const resolve = vi.fn(() => bank)
    const submit = setup(resolve)
    fill('ФИО получателя', 'Анна')
    fill('Счёт получателя', account)
    fill('БИК банка', bik)
    await waitFor(() => expect(input('Название банка')).toHaveValue(bank.bankName))
    expect(resolve).toHaveBeenCalledWith(bik, expect.any(AbortSignal))
    fireEvent.click(screen.getByText('Отправить'))
    await waitFor(() => expect(submit).toHaveBeenCalled())
    expect(submit.mock.calls[0][0]).toMatchObject({ payment: { ...bank, recipientName: 'Анна', bik, account } })
  })
  it('при смене БИК пересчитывает ключи и блокирует отправку', async () => {
    const submit = setup()
    fill('ФИО получателя', 'Анна')
    fill('БИК банка', bik)
    fill('Счёт получателя', account)
    fill('Название банка', bank.bankName)
    fill('Корреспондентский счёт', bank.corrAccount)
    fill('БИК банка', '044526226')
    await waitFor(() => expect(screen.getAllByText('Проверьте номер счёта и БИК')).toHaveLength(2))
    fireEvent.click(screen.getByText('Отправить'))
    expect(submit).not.toHaveBeenCalled()
    fill('БИК банка', bik)
    await waitFor(() => expect(screen.queryByText('Проверьте номер счёта и БИК')).not.toBeInTheDocument())
  })
  it('не заменяет ручной ввод запоздалым ответом', async () => {
    const pending = Promise.withResolvers<BankLookupResult>()
    setup(() => pending.promise)
    fill('БИК банка', bik)
    fill('Название банка', 'Вручную')
    await act(async () => pending.resolve(bank))
    expect(input('Название банка')).toHaveValue('Вручную')
  })
  it('после сброса игнорирует ответ', async () => {
    const pending = Promise.withResolvers<BankLookupResult>()
    setup(() => pending.promise)
    fill('БИК банка', bik)
    fireEvent.click(screen.getByText('Сбросить'))
    await act(async () => pending.resolve(bank))
    expect(input('Название банка')).toHaveValue('')
  })
  it('при ошибке справочника оставляет ручной ввод', async () => {
    setup(() => Promise.reject(new Error('offline')))
    fill('БИК банка', bik)
    await screen.findByText(/вручную/)
    fill('Название банка', 'Вручную')
    expect(input('Название банка')).toHaveValue('Вручную')
  })
  it.each(['company', 'entrepreneur'] as const)('проверяет тип ИНН для %s', async (type) => {
    setup(undefined, type)
    fill('ИНН', type === 'company' ? '7707083893' : '500100732259')
    expect(screen.queryByText(/Проверьте ИНН/)).not.toBeInTheDocument()
    await act(async () => {
      fill('ИНН', '7707083892')
    })
    expect(screen.getByText(/Проверьте ИНН/)).toBeVisible()
  })
})
