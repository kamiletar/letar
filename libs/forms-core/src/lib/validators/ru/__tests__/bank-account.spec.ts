import { describe, expect, it } from 'vitest'
import { validateBankAccountWithBik } from '../bank-account'
import { zRu } from '../index'

describe('Расчётный счёт', () => {
  it('принимает счёт правильной длины', () => {
    expect(zRu.bankAccount().safeParse('40702810038000000001').success).toBe(true)
  })

  it('отклоняет счёт неправильной длины', () => {
    expect(zRu.bankAccount().safeParse('4070281003800000000').success).toBe(false)
  })
})

describe('Расчётный счёт с проверкой по БИК', () => {
  it('принимает валидную пару счёт + БИК', () => {
    expect(validateBankAccountWithBik('40817810700000000001', '044525225')).toBe(true)
    expect(zRu.bankAccount('044525225').safeParse('40817810700000000002').success).toBe(false)
  })
})

describe('Корреспондентский счёт с проверкой по БИК', () => {
  it('использует пятый и шестой разряды БИК, включая ведущий ноль', () => {
    expect(validateBankAccountWithBik('30101810400000000225', '044525225', true)).toBe(true)
    expect(zRu.corrAccount('044525225').safeParse('30101810400000000225').success).toBe(true)
    expect(zRu.corrAccount('044525225').safeParse('30101810900000000225').success).toBe(false)
    expect(zRu.corrAccount('044526225').safeParse('30101810400000000225').success).toBe(false)
  })
})

describe('Корр. счёт', () => {
  it('принимает корр. счёт начинающийся с 301', () => {
    expect(zRu.corrAccount().safeParse('30101810400000000225').success).toBe(true)
  })

  it('отклоняет корр. счёт не начинающийся с 301', () => {
    expect(zRu.corrAccount().safeParse('40101810400000000225').success).toBe(false)
  })

  it('отклоняет корр. счёт неправильной длины', () => {
    expect(zRu.corrAccount().safeParse('3010181040000000022').success).toBe(false)
  })
})
