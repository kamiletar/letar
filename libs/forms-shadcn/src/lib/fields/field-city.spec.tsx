import type { AddressProvider } from '@letar/forms-core/address'
import { TestForm } from '@letar/forms-react/testing'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { createForm, Form } from '../form'
import { FieldCity } from './field-city'

function createMockProvider(): AddressProvider {
  return {
    getSuggestions: vi.fn(async (query: string) => {
      if (!query.includes('Мос')) { return [] }
      return [{ label: 'Москва', value: 'Москва', data: { city: 'Москва' } }]
    }),
  }
}

describe('FieldCity (shadcn)', () => {
  it('рендерит label и placeholder', () => {
    render(
      <TestForm defaultValues={{ city: '' }}>
        <FieldCity name="city" label="Город" provider={createMockProvider()} />
      </TestForm>,
    )

    expect(screen.getByText('Город')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Город' })).toHaveAttribute('placeholder', 'Введите город...')
  })

  it('загружает подсказки от провайдера с bounds city/settlement', async () => {
    const provider = createMockProvider()
    render(
      <TestForm defaultValues={{ city: '' }}>
        <FieldCity name="city" provider={provider} debounceMs={0} />
      </TestForm>,
    )

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Мос' } })

    await waitFor(() => {
      expect(provider.getSuggestions).toHaveBeenCalledWith(
        'Мос',
        expect.objectContaining({ bounds: { from: 'city', to: 'settlement' } }),
      )
    })
  })

  it('выбор подсказки извлекает city из data и записывает как строку', async () => {
    const provider = createMockProvider()
    render(
      <TestForm defaultValues={{ city: '' }}>
        <FieldCity name="city" provider={provider} debounceMs={0} />
      </TestForm>,
    )

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Мос' } })
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Москва' })).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('option', { name: 'Москва' }))

    expect(screen.getByRole('combobox')).toHaveValue('Москва')
  })

  it('стирание текста сразу очищает значение поля', () => {
    render(
      <TestForm defaultValues={{ city: 'Казань' }}>
        <FieldCity name="city" provider={createMockProvider()} />
      </TestForm>,
    )

    const input = screen.getByRole('combobox')
    expect(input).toHaveValue('Казань')
    fireEvent.change(input, { target: { value: '' } })
    expect(input).toHaveValue('')
  })

  it('не запрашивает подсказки короче minChars', () => {
    const provider = createMockProvider()
    render(
      <TestForm defaultValues={{ city: '' }}>
        <FieldCity name="city" provider={provider} minChars={2} debounceMs={0} />
      </TestForm>,
    )

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'М' } })
    expect(provider.getSuggestions).not.toHaveBeenCalled()
  })

  it('по умолчанию открывает справочник и учитывает limit', async () => {
    render(
      <TestForm defaultValues={{ city: '' }}>
        <FieldCity name="city" limit={2} allowOther={false} />
      </TestForm>,
    )
    const input = screen.getByRole('combobox')
    fireEvent.focus(input)
    await screen.findByRole('option', { name: 'Москва' })
    expect(screen.getAllByRole('option')).toHaveLength(2)

    fireEvent.change(input, { target: { value: 'Невымышленного города нет' } })
    await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(0))
  })

  it('явный словарь имеет приоритет, а ArrowDown и Enter выбирают с сохранением значения', async () => {
    const provider = createMockProvider()
    const onSubmit = vi.fn()
    render(
      <Form initialValue={{ city: '' }} onSubmit={onSubmit}>
        <Form.Field.City
          name="city"
          label="Город из справочника"
          source="dictionary"
          provider={provider}
          allowOther={false}
        />
        <Form.Button.Submit>Сохранить</Form.Button.Submit>
      </Form>,
    )
    const input = screen.getByRole('combobox', { name: 'Город из справочника' })
    fireEvent.change(input, { target: { value: 'Советск, Калинин' } })
    await screen.findByRole('option', { name: /Калининградская область/i }, { timeout: 5000 })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(input).toHaveValue('Советск')
    expect(provider.getSuggestions).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ city: 'Советск, Калининградская область' }))
  })

  it('может создать свой город и локализует подпись пользовательским текстом', async () => {
    render(
      <TestForm defaultValues={{ city: '' }}>
        <FieldCity name="city" source="dictionary" otherLabel="Указать город" />
      </TestForm>,
    )
    const input = screen.getByRole('combobox')
    fireEvent.change(input, { target: { value: '  Новый город  ' } })
    fireEvent.click(await screen.findByRole('option', { name: /Указать город/ }))
    await waitFor(() => expect(input).toHaveValue('Новый город'))
  })

  it('предпочитает явный провайдер провайдеру формы и токену', async () => {
    const explicit = createMockProvider()
    const context = createMockProvider()
    const AppForm = createForm({ addressProvider: context })
    render(
      <AppForm initialValue={{ city: '' }}>
        <AppForm.Field.City name="city" provider={explicit} token="field-token" debounceMs={0} />
      </AppForm>,
    )
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Мос' } })
    await waitFor(() => expect(explicit.getSuggestions).toHaveBeenCalled())
    expect(context.getSuggestions).not.toHaveBeenCalled()
  })

  // @ts-expect-error — token обязан быть string, негативный контроль типов
  const _typeCheck = <FieldCity name="city" token={42} />
})
