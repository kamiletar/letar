import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ProviderAutofillReview, type ProviderAutofillReviewProps } from './autofill-review'

const wrapper = ({ children }: { children: ReactNode }) => (
  <ChakraProvider value={defaultSystem}>{children}</ChakraProvider>
)

type Props = Pick<ProviderAutofillReviewProps, 'source' | 'resetKey'> & {
  write?: ProviderAutofillReviewProps['onWrite']
}

function Harness({ source, resetKey, write = () => {} }: Props) {
  const [values, setValues] = useState({ city: '', postalCode: 'Вручную' })
  const [edition, setEdition] = useState({ city: 0, postalCode: 0 })
  const fields = Object.keys(values).map((path) => {
    const key = path as keyof typeof values
    return {
      path,
      label: key === 'city' ? 'City' : 'Postal code',
      value: values[key],
      edited: edition[key] > 0,
      editRevision: edition[key],
    }
  })

  return (
    <>
      {fields.map(({ path, label, value }) => (
        <label key={path}>
          {label}
          <input
            value={value}
            onChange={(event) => {
              setValues({ ...values, [path]: event.target.value })
              setEdition({ ...edition, [path]: edition[path as keyof typeof values] + 1 })
            }}
          />
        </label>
      ))}
      <ProviderAutofillReview
        fields={fields}
        source={source}
        resetKey={resetKey}
        onWrite={(changes, operation) => {
          setValues((before) => ({ ...before, ...Object.fromEntries(changes.map(({ path, value }) => [path, value])) }))
          write(changes, operation)
        }}
      />
    </>
  )
}

const address: ProviderAutofillReviewProps['source'] = {
  id: 'address:fixture',
  load: () => [{ path: 'city', value: 'Казань' }, { path: 'postalCode', value: '420000' }],
}

function click(name: string) {
  fireEvent.click(screen.getByRole('button', { name, exact: true }))
}

describe('ProviderAutofillReview', () => {
  it('показывает сравнение, применяет выбранное одной группой и восстанавливает прежние значения', async () => {
    const write = vi.fn()
    render(<Harness source={address} write={write} />, { wrapper })
    click('Review suggestions')
    const review = await screen.findByRole('group', { name: 'Compare suggestions' })
    expect(within(review).getByText('Вручную', { exact: true })).toBeVisible()
    expect(within(review).getByText('420000', { exact: true })).toBeVisible()
    expect(within(review).getByRole('checkbox', { name: 'City: Казань' })).toBeChecked()
    const postalCode = within(review).getByRole('checkbox', { name: 'Postal code: 420000' })
    expect(postalCode).not.toBeChecked()
    fireEvent.click(postalCode)
    expect(screen.getByText('Selected: 2')).toBeVisible()

    click('Apply selected')
    expect(write.mock.calls).toEqual([[
      [{ path: 'city', value: 'Казань' }, { path: 'postalCode', value: '420000' }],
      'apply',
    ]])
    expect(screen.getByRole('textbox', { name: 'City' })).toHaveValue('Казань')
    click('Undo autofill')
    expect(write.mock.calls[1]).toEqual([
      [{ path: 'city', value: '' }, { path: 'postalCode', value: 'Вручную' }],
      'undo',
    ])
    expect(screen.getByRole('textbox', { name: 'Postal code' })).toHaveValue('Вручную')
  })

  it('отбрасывает запоздалый ответ и защищает поле, изменённое в ожидании', async () => {
    const old = Promise.withResolvers<readonly { path: string; value: string }[]>()
    const current = Promise.withResolvers<readonly { path: string; value: string }[]>()
    const oldLoad = vi.fn((_signal: AbortSignal) => old.promise)
    const { rerender } = render(<Harness source={{ id: 'bank:a', load: oldLoad }} />, { wrapper })
    click('Review suggestions')
    rerender(<Harness source={{ id: 'bank:b', load: () => current.promise }} />)
    expect(oldLoad.mock.calls[0]?.[0]).toHaveProperty('aborted', true)
    click('Review suggestions')
    fireEvent.change(screen.getByRole('textbox', { name: 'City' }), { target: { value: 'Мой город' } })
    await act(async () => current.resolve([{ path: 'city', value: 'Новый банк' }]))
    await act(async () => old.resolve([{ path: 'city', value: 'Старый банк' }]))
    expect(screen.queryByText('Старый банк')).not.toBeInTheDocument()
    const conflict = screen.getByRole('checkbox', { name: 'City: Новый банк' })
    expect(conflict).toBeDisabled()
    expect(conflict).not.toBeChecked()
    expect(screen.getByText('Edited during this review')).toBeVisible()
  })

  it('отмена, сброс и работа без провайдера сохраняют ручной режим', async () => {
    const response = Promise.withResolvers<readonly { path: string; value: string }[]>()
    const load = vi.fn((_signal: AbortSignal) => response.promise)
    const { rerender } = render(<Harness />, { wrapper })
    fireEvent.change(screen.getByRole('textbox', { name: 'City' }), { target: { value: 'Ручной адрес' } })
    expect(screen.queryByRole('button', { name: 'Review suggestions' })).not.toBeInTheDocument()
    expect(load).not.toHaveBeenCalled()
    rerender(<Harness source={{ id: 'address', load }} resetKey={0} />)
    click('Review suggestions')
    click('Cancel review')
    expect(load.mock.calls[0]?.[0]).toHaveProperty('aborted', true)
    click('Review suggestions')
    rerender(<Harness source={{ id: 'address', load }} resetKey={1} />)
    await act(async () => response.resolve([{ path: 'city', value: 'Не показывать' }]))
    expect(load.mock.calls[1]?.[0]).toHaveProperty('aborted', true)
    expect(screen.queryByText('Не показывать')).not.toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'City' })).toHaveValue('Ручной адрес')
  })

  it('закрывает групповую отмену после следующей ручной правки', async () => {
    render(<Harness source={address} />, { wrapper })
    click('Review suggestions')
    await screen.findByRole('group', { name: 'Compare suggestions' })
    click('Apply selected')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Undo autofill' })).toBeEnabled())
    fireEvent.change(screen.getByRole('textbox', { name: 'Postal code' }), { target: { value: 'Исправлено' } })
    expect(screen.queryByRole('button', { name: 'Undo autofill' })).not.toBeInTheDocument()
  })

  it('позволяет выбрать лишь один из неоднозначных вариантов поля', async () => {
    const write = vi.fn()
    render(
      <Harness
        source={{
          id: 'address:ambiguous',
          load: () => [{ path: 'city', value: 'Казань' }, { path: 'city', value: 'Самара' }],
        }}
        write={write}
      />,
      { wrapper },
    )
    click('Review suggestions')
    const first = await screen.findByRole('checkbox', { name: 'City: Казань' })
    const second = screen.getByRole('checkbox', { name: 'City: Самара' })
    expect(first).not.toBeChecked()
    expect(second).not.toBeChecked()
    fireEvent.click(first)
    fireEvent.click(second)
    expect(first).not.toBeChecked()
    expect(second).toBeChecked()
    click('Apply selected')
    expect(write.mock.calls).toEqual([[[{ path: 'city', value: 'Самара' }], 'apply']])
  })
})
