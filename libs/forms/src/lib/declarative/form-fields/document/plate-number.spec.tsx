import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { zRu } from '@letar/forms-core/validators/ru'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { z } from 'zod/v4'
import { Form } from '../../'

describe('Form.Document.PlateNumber', () => {
  it('показывает пробелы, сохраняет каноническое значение и восстанавливает каретку в регионе', async () => {
    const user = userEvent.setup()
    const submit = vi.fn()
    render(
      <ChakraProvider value={defaultSystem}>
        <Form initialValue={{ plate: '' }} schema={z.object({ plate: zRu.plateNumber() })} onSubmit={submit}>
          <Form.Document.PlateNumber name="plate" label="Госномер" />
          <Form.Button.Submit>Сохранить</Form.Button.Submit>
        </Form>
      </ChakraProvider>,
    )
    const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Госномер' })
    await user.click(input)
    await user.paste('A 123 BC 799')
    expect(input).toHaveValue('А 123 ВС 799')
    fireEvent.change(input, { target: { value: 'А 123 ВС 749', selectionStart: 10, selectionEnd: 10 } })
    await waitFor(() => expect(input.selectionStart).toBe(10))
    expect(input).toHaveValue('А 123 ВС 749')
    await user.click(screen.getByText('Сохранить'))
    await waitFor(() => expect(submit.mock.calls[0]?.[0]).toEqual({ plate: 'А123ВС749' }))
  })

  it('оставляет недопустимые символы видимыми, показывает ошибку и очищает поле', async () => {
    const user = userEvent.setup()
    const submit = vi.fn()
    render(
      <ChakraProvider value={defaultSystem}>
        <Form initialValue={{ plate: '' }} schema={z.object({ plate: zRu.plateNumber() })} onSubmit={submit}>
          <Form.Document.PlateNumber name="plate" label="Госномер" />
          <Form.Button.Submit>Сохранить</Form.Button.Submit>
        </Form>
      </ChakraProvider>,
    )
    const input = screen.getByRole('textbox', { name: 'Госномер' })
    await user.click(input)
    await user.paste('A 123 BZ 7!')
    expect(input).toHaveValue('А 123 ВZ 7!')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    await user.click(screen.getByText('Сохранить'))
    expect(submit).not.toHaveBeenCalled()
    await user.clear(input)
    expect(input).toHaveValue('')
  })
})
