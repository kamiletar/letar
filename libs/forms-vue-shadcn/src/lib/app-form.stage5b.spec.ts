import { AppForm } from '@letar/forms-vue/core'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { z } from 'zod'
import { setupRekaPolyfills } from './app-form.test-utils'
import { FieldRichText } from './fields/field-rich-text'

beforeEach(() => {
  setupRekaPolyfills()
})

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

describe('Этап 5 (продолжение) — FieldRichText (Reka-скин)', { timeout: 45_000 }, () => {
  it('загружается лениво и рендерит тулбар с редактором', async () => {
    const wrapper = await mountRichText()

    expect(wrapper.find('[data-field-name="content"]').exists()).toBe(true)
    expect(wrapper.findAll('button').length).toBeGreaterThan(0)
  })

  it('клик по кнопке "Полужирный" переключает состояние и подсвечивает кнопку', async () => {
    const wrapper = await mountRichText()

    const boldButton = wrapper.find('button[aria-label="Полужирный"]')
    expect(boldButton.exists()).toBe(true)
    expect(boldButton.attributes('aria-pressed')).toBe('false')

    await boldButton.trigger('click')
    await vi.waitFor(() => expect(boldButton.attributes('aria-pressed')).toBe('true'), { timeout: 2000 })
  })

  it('toolbarButtons сужает набор отрисованных кнопок', async () => {
    const wrapper = await mountRichText(['bold', 'italic'])

    const toolbarButtons = wrapper.findAll('button[aria-label]')
    expect(toolbarButtons).toHaveLength(2)
    expect(toolbarButtons.map((btn) => btn.attributes('aria-label'))).toEqual(['Полужирный', 'Курсив'])
  })
})
