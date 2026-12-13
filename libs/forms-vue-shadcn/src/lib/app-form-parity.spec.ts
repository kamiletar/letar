import { type AddressProvider } from '@letar/forms-core/address'
import { editIntentValueSchema, emptyEditIntentValue } from '@letar/forms-core/edit-intent'
import { AppForm } from '@letar/forms-vue/core'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, type VNode } from 'vue'
import { z } from 'zod'
import { setupRekaPolyfills } from './app-form.test-utils'
import { FieldCity } from './fields/field-city'
import { FieldEditIntent } from './fields/field-edit-intent'
import { FieldNumber } from './fields/field-number'
import { FieldNumberInput } from './fields/field-number-input'
import { FieldPassword } from './fields/field-password'

const schema = z.object({
  city: z.string().optional(),
  amount: z.number().max(10, 'Слишком большое число').optional(),
  apiKey: editIntentValueSchema(z.string().min(1)),
})
const unmount: (() => void)[] = []

function renderForm(
  field: () => VNode,
  values: Record<string, unknown> = {},
  addressProvider?: AddressProvider,
) {
  const submitted = vi.fn()
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(AppForm, { schema, initialValue: values, onSubmit: submitted, addressProvider }, { default: field }),
    }),
    { attachTo: document.body },
  )
  unmount.push(() => wrapper.unmount())
  return { wrapper, submitted }
}

beforeEach(setupRekaPolyfills)

afterEach(() => {
  for (const dispose of unmount.splice(0)) { dispose() }
})

describe('Дополнительные пропсы числового поля', () => {
  it.each([FieldNumber, FieldNumberInput])('передаёт min, max и step и валидирует число по схеме', async (Field) => {
    const { wrapper } = renderForm(() => h(Field, { name: 'amount', min: 0, max: 20, step: 0.25, hideControls: true }))
    const input = wrapper.get('input[type="number"]')
    expect(input.attributes()).toMatchObject({ min: '0', max: '20', step: '0.25' })
    expect(input.classes()).toContain('[appearance:textfield]')
    await input.setValue('10.25')
    await vi.waitFor(() => expect(wrapper.text()).toContain('Слишком большое число'))
  })
})

describe('Режимы FieldCity', () => {
  it('показывает справочник по алиасу, несмотря на переданный провайдер', async () => {
    const getSuggestions = vi.fn(async () => [])
    const { wrapper, submitted } = renderForm(() =>
      h(FieldCity, { name: 'city', source: 'dictionary', provider: { getSuggestions }, limit: 1, allowOther: false })
    )
    const input = wrapper.get('input[role="combobox"]')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.setValue('питер')
    const options = () => [...document.querySelectorAll<HTMLElement>('[role="option"]')]
    await vi.waitFor(() => expect(options().map((option) => option.textContent)).toEqual(['Санкт-Петербург']))
    expect(getSuggestions).not.toHaveBeenCalled()

    options()[0]?.click()
    await flushPromises()
    expect((input.element as HTMLInputElement).value).toBe('Санкт-Петербург')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(submitted).toHaveBeenCalledWith({ city: 'Санкт-Петербург' }))
  })

  it('помнит подпись ранее сохранённого значения с регионом', async () => {
    const city = 'Советск, Калининградская область'
    const { wrapper, submitted } = renderForm(() => h(FieldCity, { name: 'city' }), { city })
    const input = wrapper.get<HTMLInputElement>('input[role="combobox"]')
    await vi.waitFor(() => expect(input.element.value).toBe('Советск'))
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(submitted).toHaveBeenCalledWith({ city }))
  })

  it('использует явный провайдер до провайдера формы и token', async () => {
    const getSuggestions = vi.fn(async () => [{ label: 'Город провайдера', value: 'Город провайдера', data: {} }])
    const formProvider = { getSuggestions: vi.fn(async () => []) }
    const { wrapper } = renderForm(
      () => h(FieldCity, { name: 'city', provider: { getSuggestions }, token: 'не используется', debounceMs: 0 }),
      {},
      formProvider,
    )
    await wrapper.get('input').setValue('город')
    await vi.waitFor(() => expect(wrapper.text()).toContain('Город провайдера'))
    expect(getSuggestions).toHaveBeenCalled()
    expect(formProvider.getSuggestions).not.toHaveBeenCalled()
  })
})

describe('Явная замена значения', () => {
  it('монтирует слот, переводит фокус и очищает ввод при отмене', async () => {
    const { wrapper, submitted } = renderForm(
      () =>
        h(FieldEditIntent, { name: 'apiKey', displayValue: '********abcd', emptyValue: '' }, {
          default: () => h(FieldPassword, { name: 'apiKey.value' }),
        }),
      { apiKey: emptyEditIntentValue() },
    )
    expect(wrapper.text()).toContain('********abcd')
    expect(wrapper.find('input[type="password"]').exists()).toBe(false)
    await wrapper.get('button').trigger('click')
    const input = wrapper.get('input[type="password"]')
    expect(document.activeElement).toBe(input.element)
    await input.setValue('тестовая замена')
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() =>
      expect(submitted).toHaveBeenLastCalledWith({
        apiKey: { isEdited: true, value: 'тестовая замена' },
      })
    )
    await wrapper.findAll('button').find((button) => button.text() === 'Оставить текущее')?.trigger('click')
    expect(wrapper.find('input[type="password"]').exists()).toBe(false)
    expect(document.activeElement).toBe(wrapper.get('button').element)
    await wrapper.get('form').trigger('submit')
    await vi.waitFor(() => expect(submitted).toHaveBeenLastCalledWith({ apiKey: emptyEditIntentValue() }))
  })
})
