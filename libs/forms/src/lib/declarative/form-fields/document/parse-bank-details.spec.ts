import { describe, expect, it } from 'vitest'
import { parseBankDetails } from './parse-bank-details'

const bik = '040000000'
const account = '00000000000000000000'
const corrAccount = '30100000000000000006'

describe('parseBankDetails', () => {
  it('извлекает подписанные реквизиты и проверяет оба счёта по БИК', () => {
    const suggestions = parseBankDetails([
      'Получатель: Учебный получатель',
      'ИНН: 123',
      'КПП: 0000 01 000',
      'БИК: 040 000 000',
      `Расчётный счёт: ${account}`,
      `Корр. счет: ${corrAccount}`,
      'Банк: Игнорировать',
    ].join('\r\n'))

    expect(suggestions).toEqual({
      recipientName: { status: 'valid', values: ['Учебный получатель'] },
      inn: { status: 'invalid', values: ['123'] },
      kpp: { status: 'valid', values: ['000001000'] },
      bik: { status: 'valid', values: [bik] },
      account: { status: 'valid', values: [account] },
      corrAccount: { status: 'valid', values: [corrAccount] },
    })
  })

  it('объединяет повторы и ждёт выбора из нескольких БИК', () => {
    const suggestions = parseBankDetails([
      'БИК: 040 000 000',
      'БИК: 040000000',
      'БИК банка: 040000001',
      `р/с: ${account}`,
      `к/с: ${corrAccount}`,
    ].join('\n'))

    expect(suggestions).toEqual({
      bik: { status: 'conflict', values: [bik, '040000001'] },
      account: { status: 'needs-bik', values: [account] },
      corrAccount: { status: 'needs-bik', values: [corrAccount] },
    })
  })

  it('сохраняет кандидатов с ошибками формата или контрольной суммы', () => {
    const suggestions = parseBankDetails([
      `БИК: ${bik}`,
      'р/с: 00000000000000000001',
      'к/с: 30100000000000000007',
      'ИНН: 1x2',
      'КПП:',
    ].join('\n'))

    expect(suggestions).toEqual({
      bik: { status: 'valid', values: [bik] },
      account: { status: 'invalid', values: ['00000000000000000001'] },
      corrAccount: { status: 'invalid', values: ['30100000000000000007'] },
      inn: { status: 'invalid', values: ['1x2'] },
    })
  })

  it('игнорирует неподписанный текст и допускает неполный набор', () => {
    expect(parseBankDetails('Описание: пример\n040000001\nПлательщик: Пример')).toEqual({})
    expect(parseBankDetails(`Счёт получателя: ${account}\nБИК: 000`)).toEqual({
      account: { status: 'needs-bik', values: [account] },
      bik: { status: 'invalid', values: ['000'] },
    })
  })
})
