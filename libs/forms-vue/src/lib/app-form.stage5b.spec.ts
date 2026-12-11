import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { z } from 'zod'
import { AppForm } from './core/app-form'
import { FieldRichText } from './fields/field-rich-text'

const stage5bSchema = z.object({
  content: z.string().optional().meta({ ui: { title: 'Содержимое' } }),
})

function Stage5bTestForm(toolbarButtons?: string[]) {
  return defineComponent({
    setup() {
      return () =>
        h(
          AppForm,
          { schema: stage5bSchema, initialValue: {}, onSubmit: () => {} },
          {
            default: () => [h(FieldRichText, { name: 'content', toolbarButtons })],
          },
        )
    },
  })
}

async function mountRichText(toolbarButtons?: string[]) {
  const wrapper = mount(Stage5bTestForm(toolbarButtons))
  // Первый mount запускает импорт реализации и её зависимостей.
  await import('./fields/field-rich-text-impl')
  await vi.waitFor(() => wrapper.get('[data-field-name="content"] [contenteditable="true"]'), { timeout: 2_000 })
  return wrapper
}

describe('Этап 5 (продолжение) — FieldRichText', { timeout: 45_000 }, () => {
  it('загружается лениво и рендерит тулбар с редактором', async () => {
    const wrapper = await mountRichText()

    expect(wrapper.find('.letar-field__richtext').exists()).toBe(true)
    expect(wrapper.find('.letar-field__richtext-toolbar').exists()).toBe(true)
  })

  it('клик по кнопке "B" переключает полужирный и подсвечивает кнопку', async () => {
    const wrapper = await mountRichText()

    const boldButton = wrapper.findAll('.letar-field__richtext-btn').find((btn) => btn.text() === 'B')
    expect(boldButton).toBeTruthy()
    expect(boldButton!.attributes('aria-pressed')).toBe('false')

    await boldButton!.trigger('click')
    await vi.waitFor(() => expect(boldButton!.attributes('aria-pressed')).toBe('true'), { timeout: 2000 })
  })

  it('toolbarButtons сужает набор отрисованных кнопок', async () => {
    const wrapper = await mountRichText(['bold', 'italic'])

    const buttons = wrapper.findAll('.letar-field__richtext-btn')
    expect(buttons).toHaveLength(2)
    expect(buttons.map((btn) => btn.text())).toEqual(['B', 'I'])
  })
})
