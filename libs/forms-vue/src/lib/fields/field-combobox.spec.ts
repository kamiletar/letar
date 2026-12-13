import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { z } from 'zod'
import { AppForm } from '../core/app-form'
import { FieldCombobox, type FieldComboboxOption } from './field-combobox'
import { FieldInput } from './field-input'

const schema = z.object({ category: z.string(), parent: z.string().meta({ ui: { title: 'Родитель' } }) })
const options: FieldComboboxOption[] = [
  { value: 'a', label: 'Первая', group: 'Группа' },
  { value: 'b', label: 'Недоступна', disabled: true, group: 'Группа' },
  { value: 'c', label: 'Ожидает', pending: true },
  { value: 'd', label: 'Последняя' },
]
const mounted: Array<{ unmount(): void }> = []

function mountForm(
  props: Partial<InstanceType<typeof FieldCombobox>['$props']>,
  category = '',
  parent = '',
) {
  const submitted = vi.fn()
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(AppForm, { schema, initialValue: { category, parent }, onSubmit: submitted }, {
          default: () => [
            h(FieldInput, { name: 'parent', label: 'Родитель' }),
            h(FieldCombobox, { name: 'category', label: 'Категория', ...props }),
          ],
        }),
    }),
    { attachTo: document.body },
  )
  mounted.push(wrapper)
  return { wrapper, input: wrapper.get<HTMLInputElement>('input[role="combobox"]'), submitted }
}

afterEach(() => {
  for (const wrapper of mounted.splice(0)) {
    wrapper.unmount()
  }
})

describe('FieldCombobox', () => {
  it('показывает группы, позиционирует список и выбирает доступные опции клавиатурой', async () => {
    const renderOption = vi.fn((option: FieldComboboxOption) => h('strong', option.label))
    const { wrapper, input, submitted } = mountForm({ options, renderOption })
    await input.trigger('keydown', { key: 'ArrowDown' })
    const listbox = wrapper.get('[role="listbox"]')
    const rows = listbox.findAll('[role="option"]')
    expect(input.attributes('aria-controls')).toBe(listbox.attributes('id'))
    expect(input.attributes('aria-activedescendant')).toBe(rows[0]?.attributes('id'))
    expect(listbox.find('[role="group"][aria-label="Группа"]').exists()).toBe(true)
    expect(renderOption).toHaveBeenCalledWith(options[2], { selected: false, disabled: false, pending: true })

    await flushPromises()
    expect(wrapper.get<HTMLElement>('.letar-field__combobox-popup').element.style.position).toBe('absolute')
    expect(wrapper.get<HTMLElement>('.letar-field__combobox-popup').element.style.overflowY).toBe('auto')

    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(input.attributes('aria-activedescendant')).toBe(rows[3]?.attributes('id'))
    await input.trigger('keydown', { key: 'Home' })
    expect(input.attributes('aria-activedescendant')).toBe(rows[0]?.attributes('id'))
    await input.trigger('keydown', { key: 'End' })
    await input.trigger('keydown', { key: 'Enter' })
    expect(input.element.value).toBe('Последняя')
    expect(input.attributes('aria-expanded')).toBe('false')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(submitted).toHaveBeenCalledWith({ category: 'd', parent: '' })
  })

  it('загружает подпись отдельно и сохраняет серверное ранжирование без локальной фильтрации', async () => {
    const resolver: { resolve?: (value: FieldComboboxOption) => void } = {}
    const loadSelected = vi.fn(() =>
      new Promise<FieldComboboxOption>((resolve) => {
        resolver.resolve = resolve
      })
    )
    const loadOptions = vi.fn(async () => [{ label: 'Серверный результат', value: 'b' }])
    const { wrapper, input } = mountForm({
      loadSelected,
      loadOptions,
      debounce: 0,
      getLabel: (option) => (option as FieldComboboxOption).label,
      getValue: (option) => (option as FieldComboboxOption).value,
    }, 'a')
    expect(input.element.value).toBe('a')
    expect(loadOptions).not.toHaveBeenCalled()
    await input.setValue('синоним')
    resolver.resolve?.({ label: 'Подпись сохранённой записи', value: 'a' })
    await vi.waitFor(() => {
      expect(loadOptions).toHaveBeenCalledWith('синоним', expect.objectContaining({ signal: expect.any(AbortSignal) }))
      expect(wrapper.get('[role="option"]').text()).toBe('Серверный результат')
    })
    expect(input.element.value).toBe('синоним')
    await input.trigger('keydown', { key: 'Escape' })
    expect(input.element.value).toBe('Подпись сохранённой записи')
    expect(input.attributes('aria-expanded')).toBe('false')
  })

  it('отключает поле до выбора родителя и очищает выбранное при его смене', async () => {
    const loadOptions = vi.fn(async () => options)
    const { wrapper, input } = mountForm({
      loadOptions,
      debounce: 0,
      dependsOn: 'parent',
      minChars: 0,
      getLabel: (option) => (option as FieldComboboxOption).label,
      getValue: (option) => (option as FieldComboboxOption).value,
    })
    expect(input.element.disabled).toBe(true)
    expect(input.attributes('placeholder')).toContain('Родитель')
    const parent = wrapper.get('input[name="parent"]')
    await parent.setValue('first')
    await input.trigger('focus')
    await vi.waitFor(() => {
      expect(loadOptions).toHaveBeenCalledWith('', expect.objectContaining({ deps: { parent: 'first' } }))
      expect(wrapper.findAll('[role="option"]')).toHaveLength(4)
    })
    await wrapper.get('[role="option"]').trigger('click')
    expect(input.element.value).toBe('Первая')
    await parent.setValue('second')
    expect(input.element.value).toBe('')
    expect(wrapper.text()).toContain('очищено')
  })

  it('показывает ожидающее создание и применяет последующее редактирование', async () => {
    const resolver: { resolve?: (value: FieldComboboxOption) => void } = {}
    const onCreate: NonNullable<InstanceType<typeof FieldCombobox>['$props']['onCreate']> = async (label, ctx) => {
      ctx.optimistic({ label })
      return new Promise<FieldComboboxOption>((resolve) => {
        resolver.resolve = resolve
      })
    }
    const onUpdate = vi.fn(async () => ({ value: 'edited', label: 'Отредактирована' }))
    const { wrapper, input, submitted } = mountForm({ options: [], onCreate, onUpdate })
    await input.setValue('Новая')
    await input.trigger('keydown', { key: 'Enter' })
    expect(input.element.value).toBe('Новая')
    await input.trigger('click')
    expect(wrapper.get('[role="option"]').attributes('aria-busy')).toBe('true')
    expect(input.attributes('aria-activedescendant')).toBeUndefined()
    resolver.resolve?.({ value: 'new', label: 'Подтверждена' })
    await flushPromises()
    expect(input.element.value).toBe('Подтверждена')
    await wrapper.get('[data-part="edit-button"]').trigger('click')
    await flushPromises()
    expect(input.element.value).toBe('Отредактирована')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(submitted).toHaveBeenCalledWith({ category: 'edited', parent: '' })
  })
})
