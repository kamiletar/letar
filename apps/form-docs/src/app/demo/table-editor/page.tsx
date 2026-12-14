'use client'

import { Box, Heading, Stack, Text } from '@chakra-ui/react'
import { createForm } from '@letar/forms'
import { FieldTableEditor } from '@letar/forms/table-editor'
import { useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const labels = {
  en: {
    heading: 'TableEditor Demo',
    description: 'Inline-editable table with Excel paste, computed columns, and footer aggregations.',
    product: 'Product',
    quantity: 'Qty',
    price: 'Price',
    customer: 'Customer',
    total: 'Total',
    footer: 'Total:',
    add: 'Add item',
    submit: 'Place Order',
    productError: 'Enter a product.',
    quantityError: 'Enter at least one unit.',
    priceError: 'Enter a price of zero or more.',
    customerError: 'Enter a customer.',
    itemsError: 'Add at least one item.',
    empty: 'No items yet',
  },
  ru: {
    heading: 'Редактор таблицы (TableEditor)',
    description: 'Редактируйте значения в ячейках, вставляйте строки из Excel и проверяйте вычисляемые столбцы и итог.',
    product: 'Товар',
    quantity: 'Кол-во',
    price: 'Цена',
    customer: 'Клиент',
    total: 'Сумма',
    footer: 'Итого:',
    add: 'Добавить товар',
    submit: 'Оформить заказ',
    productError: 'Укажите товар.',
    quantityError: 'Укажите хотя бы одну единицу.',
    priceError: 'Укажите цену от нуля.',
    customerError: 'Укажите клиента.',
    itemsError: 'Добавьте хотя бы один товар.',
    empty: 'В заказе пока нет товаров',
  },
}

// Тяжёлое поле подключается подпутём @letar/forms/table-editor, ключ совпадает с именем поля
const OrderForm = createForm({ extraFields: { TableEditor: FieldTableEditor } })

function makeSchema(copy: typeof labels.en) {
  const ItemSchema = z.object({
    product: z
      .string()
      .min(1, copy.productError)
      .meta({ ui: { title: copy.product } }),
    qty: z
      .number()
      .min(1, copy.quantityError)
      .meta({ ui: { title: copy.quantity } }),
    price: z
      .number()
      .min(0, copy.priceError)
      .meta({ ui: { title: copy.price } }),
  })

  return z
    .object({
      customer: z
        .string()
        .min(1, copy.customerError)
        .meta({ ui: { title: copy.customer } }),
      items: z.array(ItemSchema).min(1, copy.itemsError),
    })
    .strip()
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

function TableEditorDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [result, setResult] = useState<Record<string, unknown> | null>(null)

  return (
    <Box maxW="900px" mx="auto" py={8} px={4}>
      <Stack gap={6}>
        <Heading size="xl">{copy.heading}</Heading>
        <Text color="fg.muted">
          {copy.description}
        </Text>

        <OrderForm
          schema={schemas[locale]}
          initialValue={{
            customer: '',
            items: [
              { product: 'Laptop', qty: 2, price: 999 },
              { product: 'Mouse', qty: 5, price: 29 },
            ],
          }}
          onSubmit={(data) => setResult(data as Record<string, unknown>)}
        >
          <OrderForm.Field.String name="customer" />
          <OrderForm.Field.TableEditor
            name="items"
            columns={[
              { name: 'product', label: copy.product, width: '40%' },
              { name: 'qty', label: copy.quantity, width: '15%', align: 'right' },
              { name: 'price', label: copy.price, width: '15%', align: 'right' },
              {
                name: 'total',
                computed: (row: Record<string, unknown>) => (Number(row.qty) || 0) * (Number(row.price) || 0),
                label: copy.total,
              },
            ]}
            footer={[{ column: 'total', aggregate: 'sum', label: copy.footer }]}
            addLabel={copy.add}
            emptyText={copy.empty}
            sortable
          />
          <OrderForm.Button.Submit>{copy.submit}</OrderForm.Button.Submit>
        </OrderForm>

        <SubmittedDataPreview data={result} />
      </Stack>
    </Box>
  )
}

export default function TableEditorDemoPage() {
  return (
    <DemoLocaleProvider>
      <TableEditorDemo />
    </DemoLocaleProvider>
  )
}
