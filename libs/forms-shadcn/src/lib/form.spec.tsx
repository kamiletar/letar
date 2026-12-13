import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod/v4'
import { createForm, FieldString, Form } from '../index'

describe('Form (shadcn)', () => {
  it('показывает начальное значение и отправляет изменённые данные', async () => {
    const onSubmit = vi.fn()
    render(
      <Form initialValue={{ title: 'Черновик' }} onSubmit={onSubmit}>
        <Form.Field.String name="title" label="Название" />
        <Form.Button.Submit>Сохранить</Form.Button.Submit>
      </Form>,
    )

    const input = screen.getByRole('textbox', { name: 'Название' })
    expect(input).toHaveValue('Черновик')
    fireEvent.change(input, { target: { value: 'Готово' } })
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))

    await waitFor(() => expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ title: 'Готово' }))
  })

  it('проверяет схему и поддерживает поля приложения из createForm', async () => {
    const AppForm = createForm({ extraFields: { Title: FieldString } })
    const onSubmit = vi.fn()
    render(
      <AppForm
        initialValue={{ title: '' }}
        onSubmit={onSubmit}
        schema={z.object({ title: z.string().min(2, 'Введите два символа') })}
      >
        <AppForm.Field.Title name="title" label="Название" />
        <AppForm.Button.Submit>Сохранить</AppForm.Button.Submit>
      </AppForm>,
    )

    const save = screen.getByRole('button', { name: 'Сохранить' })
    fireEvent.click(save)
    expect(await screen.findByText('Введите два символа')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()

    const input = screen.getByRole('textbox', { name: 'Название' })
    expect(input).toHaveAttribute('aria-required', 'true')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    fireEvent.change(input, { target: { value: 'Готово' } })
    fireEvent.click(save)
    await waitFor(() => expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ title: 'Готово' }))
  })
})
