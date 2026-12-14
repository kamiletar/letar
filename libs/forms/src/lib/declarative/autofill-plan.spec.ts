import { describe, expect, it, vi } from 'vitest'
import {
  type AutofillFieldSnapshot,
  type AutofillResponse,
  beginAutofillRequest,
  planAutofill,
  prepareAutofillChanges,
} from './autofill-plan'

const bankName = 'payment.bankName'
const account = 'payment.corrAccount'
const allowBank = new Set([bankName, account])
const bankValues = new Map<string, AutofillFieldSnapshot>([
  [bankName, { value: '', touched: false, revision: 0 }],
  [account, { value: '', touched: false, revision: 0 }],
])

describe('план автозаполнения', () => {
  it('принимает только свежий ответ при обратном порядке завершения запросов', async () => {
    const older = beginAutofillRequest(0, 'bank:alpha', bankValues)
    const newer = beginAutofillRequest(older.version, 'bank:beta', bankValues)
    const first = Promise.withResolvers<AutofillResponse>()
    const second = Promise.withResolvers<AutofillResponse>()
    const resolvePlans = Promise.all(
      [first.promise, second.promise].map(async (response) =>
        planAutofill(newer, await response, allowBank, bankValues)
      ),
    )
    second.resolve({ source: 'bank:beta', version: newer.version, candidates: [{ path: bankName, value: 'Бета' }] })
    first.resolve({ source: 'bank:alpha', version: older.version, candidates: [{ path: bankName, value: 'Альфа' }] })
    const [stale, ready] = await resolvePlans
    expect(stale).toEqual({ status: 'stale', proposals: [] })
    expect(ready.proposals).toEqual([{
      path: bankName,
      source: 'bank:beta',
      version: newer.version,
      currentValue: '',
      proposedValue: 'Бета',
      selected: true,
      status: 'available',
    }])
    expect(planAutofill(newer, { source: 'bank:alpha', version: newer.version, candidates: [] }, allowBank, bankValues))
      .toEqual({ status: 'stale', proposals: [] })
  })

  it('выбирает только однозначные заполнения пустых нетронутых полей', () => {
    const values = new Map<string, AutofillFieldSnapshot>([
      [bankName, { value: null, touched: false, revision: 0 }],
      [account, { value: '', touched: true, revision: 2 }],
      ['address.floor', { value: 0, touched: false, revision: 0 }],
      ['address.isOffice', { value: false, touched: false, revision: 0 }],
      ['address.city', { value: 'Москва', touched: false, revision: 0 }],
    ])
    const request = beginAutofillRequest(0, 'fixture', values)
    const plan = planAutofill(
      request,
      {
        source: 'fixture',
        version: request.version,
        candidates: [
          { path: bankName, value: 'Учебный банк' },
          { path: bankName, value: 'Учебный банк' },
          { path: account, value: '111' },
          { path: 'address.floor', value: 2 },
          { path: 'address.isOffice', value: true },
          { path: 'address.city', value: 'Москва' },
          { path: 'address.city', value: 'Казань' },
          { path: 'address.city', value: ' ' },
          { path: 'untrusted.path', value: 'Не показывать' },
        ],
      },
      new Set(values.keys()),
      values,
    )
    expect(plan.proposals.map(({ path, selected, status }) => [path, selected, status])).toEqual([
      [bankName, true, 'available'],
      [account, false, 'available'],
      ['address.floor', false, 'available'],
      ['address.isOffice', false, 'available'],
      ['address.city', false, 'choice-required'],
    ])
    expect(prepareAutofillChanges(request, plan, values).changes).toEqual([{
      path: bankName,
      source: 'fixture',
      version: request.version,
      previousValue: null,
      nextValue: 'Учебный банк',
    }])
    expect(prepareAutofillChanges(request, plan, values, new Map([['address.city', 'Казань']])).changes)
      .toMatchObject([{ path: 'address.city', previousValue: 'Москва', nextValue: 'Казань' }])
    expect(values.get(bankName)?.value).toBeNull()
  })

  it('защищает правки во время запроса и после показа предложений', () => {
    const request = beginAutofillRequest(0, 'bank:alpha', bankValues)
    const response = {
      source: 'bank:alpha',
      version: request.version,
      candidates: [{ path: bankName, value: 'Альфа' }, { path: account, value: '111' }],
    }
    const changedDuringRequest = new Map(bankValues)
    changedDuringRequest.set(bankName, { value: '', touched: true, revision: 2 })
    const plan = planAutofill(request, response, allowBank, changedDuringRequest)
    expect(plan.proposals.map(({ status, selected }) => [status, selected]))
      .toEqual([['field-changed', false], ['available', true]])

    const changedAfterReview = new Map(changedDuringRequest)
    changedAfterReview.set(account, { value: 'Вручную', touched: true, revision: 1 })
    const prepared = prepareAutofillChanges(
      request,
      plan,
      changedAfterReview,
      new Map([[bankName, 'Альфа'], [account, '111']]),
    )
    expect(prepared.changes).toEqual([])
    expect(prepared.plan.proposals.map(({ currentValue, status }) => [currentValue, status]))
      .toEqual([['', 'field-changed'], ['Вручную', 'field-changed']])
  })

  it('передаёт группу для отмены и отбрасывает равные варианты при повторном ответе адреса', () => {
    const city = 'delivery.city'
    const postalCode = 'delivery.postalCode'
    const current = new Map<string, AutofillFieldSnapshot>([
      [city, { value: undefined, touched: false, revision: 0 }],
      [postalCode, { value: '  ', touched: false, revision: 0 }],
    ])
    const request = beginAutofillRequest(0, 'address:fixture', current)
    const response = {
      source: 'address:fixture',
      version: request.version,
      candidates: [{ path: city, value: 'Казань' }, { path: postalCode, value: '420000' }],
    }
    const allowed = new Set(current.keys())
    const reviewed = planAutofill(request, response, allowed, current)
    const { changes } = prepareAutofillChanges(request, reviewed, current)
    expect(changes).toMatchObject([
      { path: city, previousValue: undefined, nextValue: 'Казань' },
      { path: postalCode, previousValue: '  ', nextValue: '420000' },
    ])
    expect(current.get(postalCode)?.value).toBe('  ')
    const afterApply = new Map(current)
    for (const { path, nextValue } of changes) {
      afterApply.set(path, { value: nextValue, touched: false, revision: 1 })
    }
    expect(planAutofill(request, response, allowed, afterApply).proposals).toEqual([])
    expect(prepareAutofillChanges(request, reviewed, afterApply).changes).toEqual([])
  })

  it('сбрасывает предложения при отмене или reset и не запрашивает данные без провайдера', () => {
    const request = beginAutofillRequest(0, 'bank:alpha', bankValues)
    const response = {
      source: 'bank:alpha',
      version: request.version,
      candidates: [{ path: bankName, value: 'Альфа' }],
    }
    const plan = planAutofill(request, response, allowBank, bankValues)
    const cancelled = beginAutofillRequest(request.version, null)
    const reset = beginAutofillRequest(cancelled.version, 'bank:alpha', bankValues)
    expect(prepareAutofillChanges(cancelled, plan, bankValues)).toEqual({
      plan: { status: 'stale', proposals: [] },
      changes: [],
    })
    expect(planAutofill(reset, response, allowBank, bankValues)).toEqual({ status: 'stale', proposals: [] })
    const provider = vi.fn()
    if (cancelled.source !== null) { provider(cancelled.source) }
    expect(provider).not.toHaveBeenCalled()
  })
})
