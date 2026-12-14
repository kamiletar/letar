import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { FormI18nProvider, type TranslateFunction } from '@letar/forms-react'
import { render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Form } from '../../index'
import { FieldTableEditor } from './field-table-editor'
import { useTableEditorText } from './table-copy'

function renderTable({
  locale,
  t,
  addLabel,
  emptyText,
  rows = [{ item: 'Laptop' }],
}: {
  locale?: string
  t?: TranslateFunction
  addLabel?: string
  emptyText?: string
  rows?: { item: string }[]
} = {}) {
  const table = (
    <Form initialValue={{ rows }} onSubmit={() => {}}>
      <FieldTableEditor
        name="rows"
        columns={[{ name: 'item', label: 'Product' }]}
        addLabel={addLabel}
        emptyText={emptyText}
      />
    </Form>
  )

  render(
    <ChakraProvider value={defaultSystem}>
      {locale ? <FormI18nProvider locale={locale} t={t}>{table}</FormI18nProvider> : table}
    </ChakraProvider>,
  )
}

describe('Локализация TableEditor', () => {
  it('склоняет счётчик строк по правилам русского языка', () => {
    const { result } = renderHook(useTableEditorText)
    const counts = [0, 1, 2, 5, 11, 21, 22, 25]

    expect(counts.map(result.current.rowCount)).toEqual([
      '0 строк',
      '1 строка',
      '2 строки',
      '5 строк',
      '11 строк',
      '21 строка',
      '22 строки',
      '25 строк',
    ])
  })

  it.each([undefined, 'ru-RU'])('сохраняет русский текст при локали %s', (locale) => {
    renderTable({ locale })

    expect(screen.getByText('+ Добавить строку')).toBeInTheDocument()
    expect(screen.getByText('+ Добавить')).toBeInTheDocument()
    expect(screen.getByText('1 строка')).toBeInTheDocument()
    expect(screen.getByLabelText('Удалить строку')).toBeInTheDocument()
    expect(screen.getByLabelText('Удалить')).toBeInTheDocument()
  })

  it('переводит встроенные подписи в обоих представлениях', () => {
    renderTable({ locale: 'en-US' })

    expect(screen.getByText('+ Add row')).toBeInTheDocument()
    expect(screen.getByText('+ Add')).toBeInTheDocument()
    expect(screen.getByText('1 row')).toBeInTheDocument()
    expect(screen.getByLabelText('Delete row')).toBeInTheDocument()
    expect(screen.getByLabelText('Delete')).toBeInTheDocument()
  })

  it('сначала применяет явные подписи, затем частичный словарь, затем перевод по умолчанию', () => {
    renderTable({
      locale: 'en',
      t: (key, params) => {
        if (key === 'forms.tableEditor.addRow') { return 'New row' }
        if (key === 'forms.tableEditor.rowCount') { return `Rows total: ${params?.count}` }
        return key
      },
      addLabel: 'Add product',
      emptyText: 'No products',
      rows: [],
    })

    expect(screen.getAllByText('+ Add product')).toHaveLength(2)
    expect(screen.getAllByText('No products')).toHaveLength(2)
    expect(screen.getByText('Rows total: 0')).toBeInTheDocument()
    expect(screen.queryByText('+ New row')).not.toBeInTheDocument()
  })
})
