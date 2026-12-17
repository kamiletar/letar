import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { z } from 'zod/v4'

import { Form } from '../../'

const options = [
  { value: '', label: 'Все категории' },
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular', disabled: true },
]

function ChakraWrapper({ children }: { children: ReactNode }) {
  return <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>
}

beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  Element.prototype.scrollTo = vi.fn()
  Element.prototype.scrollIntoView = vi.fn()
})

afterAll(() => {
  vi.unstubAllGlobals()
})

describe('Form.Field.Select — нативный контракт', () => {
  it('сохраняет имя и значение при поиске и сбрасывает выбор к исходному', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const onChange = vi.fn()
    const { container } = render(
      <Form
        initialValue={{ filters: { category: 'react' } }}
        onSubmit={onSubmit}
        onFieldChange={{ 'filters.category': onChange }}
      >
        <Form.Field.Select name="filters.category" label="Категория" options={options} searchable />
        <Form.Button.Reset>Сбросить</Form.Button.Reset>
        <button type="reset">Сбросить нативно</button>
        <Form.Button.Submit>Отправить</Form.Button.Submit>
      </Form>,
      { wrapper: ChakraWrapper },
    )

    const form = container.querySelector('form')!
    const trigger = screen.getByRole('combobox', { name: 'Категория' })
    expect(trigger).toHaveTextContent('React')
    expect(new FormData(form).get('filters.category')).toBe('react')

    await user.click(trigger)
    const search = screen.getAllByRole('combobox').find((control) => control.tagName === 'INPUT')!
    fireEvent.change(search, { target: { value: 'vu' } })
    await waitFor(() => expect(screen.queryByRole('option', { name: 'React' })).not.toBeInTheDocument())
    expect(new FormData(form).get('filters.category')).toBe('react')

    await user.click(screen.getByRole('option', { name: 'Vue' }))
    expect(trigger).toHaveTextContent('Vue')
    expect(new FormData(form).getAll('filters.category')).toEqual(['vue'])
    expect(onChange).toHaveBeenCalledOnce()
    await user.click(screen.getByRole('button', { name: 'Сбросить', exact: true }))
    expect(trigger).toHaveTextContent('React')
    expect(new FormData(form).get('filters.category')).toBe('react')

    await user.click(trigger)
    await user.click(screen.getByRole('option', { name: 'Vue' }))
    await user.click(screen.getByRole('button', { name: 'Отправить' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce())
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ filters: { category: 'vue' } })

    await user.click(trigger)
    await user.click(screen.getByRole('option', { name: 'Все категории' }))
    expect(new FormData(form).get('filters.category')).toBe('')
    await user.click(screen.getByRole('button', { name: 'Сбросить нативно' }))
    expect(trigger).toHaveTextContent('React')
    expect(new FormData(form).get('filters.category')).toBe('react')
    await user.click(screen.getByRole('button', { name: 'Сбросить нативно' }))
    expect(new FormData(form).get('filters.category')).toBe('react')
  })

  it('передаёт явное пустое значение и сохраняет нативные disabled-состояния', () => {
    const { container } = render(
      <Form
        initialValue={{ category: '', disabledField: 'react', disabledOption: 'angular', placeholder: '' }}
        onSubmit={vi.fn()}
      >
        <Form.Field.Select name="category" label="Категория" options={options} />
        <Form.Field.Select name="disabledField" label="Отключённое поле" options={options} disabled />
        <Form.Field.Select name="disabledOption" label="Отключённый вариант" options={options} />
        <Form.Field.Select name="placeholder" label="Выбор" options={options.slice(1)} placeholder="Выберите" />
      </Form>,
      { wrapper: ChakraWrapper },
    )

    const controls = screen.getAllByRole('combobox')
    const ids = controls.map((control) => control.id)
    expect(ids.every(Boolean)).toBe(true)
    expect(new Set(ids).size).toBe(controls.length)
    expect(screen.getByRole('combobox', { name: 'Отключённое поле' })).toBeDisabled()
    expect(screen.getByRole('combobox', { name: 'Выбор' })).toHaveTextContent('Выберите')
    const form = container.querySelector('form')!
    const data = new FormData(form)
    expect(data.getAll('category')).toEqual([''])
    expect(data.has('disabledField')).toBe(false)
    expect(form.querySelector('select[name="disabledOption"] option[value="angular"]')).toBeDisabled()
    expect(form.querySelector('select[name="placeholder"] option[value=""]')).toBeDisabled()
  })

  it('связывает подпись, подсказку и ошибку с видимым полем', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const { container } = render(
      <Form
        initialValue={{ category: '' }}
        schema={z.object({ category: z.string().min(1, 'Выберите категорию') })}
        onSubmit={onSubmit}
        validateOn="blur"
      >
        <Form.Field.Select
          name="category"
          label="Категория"
          helperText="Категория объявления"
          options={options}
          required
        />
        <Form.Button.Submit>Отправить</Form.Button.Submit>
      </Form>,
      { wrapper: ChakraWrapper },
    )

    const trigger = screen.getByRole('combobox', { name: 'Категория' })
    expect(trigger).toHaveAttribute('aria-required', 'true')
    expect(trigger).toHaveAccessibleDescription('Категория объявления')
    expect(container.querySelector('select')).toBeRequired()

    await user.tab()
    expect(trigger).toHaveFocus()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Отправить' })).toHaveFocus()
    await waitFor(() => expect(trigger).toHaveAccessibleDescription('Выберите категорию'))
    expect(trigger).toHaveAttribute('aria-invalid', 'true')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('оставляет список внутри нативного диалога и возвращает фокус по Escape', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <dialog open aria-label="Регистрация">
        <Form initialValue={{ category: 'react' }}>
          <Form.Field.Select name="category" label="Категория" options={options} />
        </Form>
      </dialog>,
      { wrapper: ChakraWrapper },
    )

    const dialog = container.querySelector('dialog')!
    const trigger = screen.getByRole('combobox', { name: 'Категория' })
    await user.click(trigger)
    expect(dialog).toContainElement(screen.getByRole('listbox'))
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
    await waitFor(() => expect(trigger).toHaveFocus())
  })
})
