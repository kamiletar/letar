'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Box, Heading, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const labels = {
  en: {
    heading: 'Calculated Fields',
    description: 'Auto-computed fields that update when dependent values change.',
    unitPrice: 'Unit Price',
    quantity: 'Quantity',
    subtotal: 'Subtotal',
    discount: 'Discount (%)',
    finalPrice: 'Final Price',
    submit: 'Submit Order',
  },
  ru: {
    heading: 'Вычисляемые поля',
    description: 'Результат пересчитывается при изменении связанных полей.',
    unitPrice: 'Цена за единицу',
    quantity: 'Количество',
    subtotal: 'Промежуточный итог',
    discount: 'Скидка (%)',
    finalPrice: 'Итоговая цена',
    submit: 'Отправить заказ',
  },
}

function CalculatedDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [result, setResult] = useState<Record<string, unknown> | null>(null)

  return (
    <Box maxW="600px" mx="auto" py={8} px={4}>
      <Stack gap={6}>
        <Heading size="xl">{copy.heading}</Heading>
        <Text color="fg.muted">{copy.description}</Text>

        <Form
          initialValue={{ price: 1500, qty: 3, discount: 10, total: 0, finalPrice: 0 }}
          onSubmit={(data) => setResult(data as Record<string, unknown>)}
        >
          <Form.Field.Number name="price" label={copy.unitPrice} />
          <Form.Field.Number name="qty" label={copy.quantity} />
          <Form.Field.Calculated
            name="total"
            label={copy.subtotal}
            compute={(v) => (Number(v.price) || 0) * (Number(v.qty) || 0)}
            format={(v) => `${Number(v).toLocaleString(locale)} $`}
            deps={['price', 'qty']}
          />
          <Form.Field.Number name="discount" label={copy.discount} />
          <Form.Field.Calculated
            name="finalPrice"
            label={copy.finalPrice}
            compute={(v) => {
              const sub = (Number(v.price) || 0) * (Number(v.qty) || 0)
              return sub * (1 - (Number(v.discount) || 0) / 100)
            }}
            format={(v) => `${Number(v).toLocaleString(locale)} $`}
            deps={['price', 'qty', 'discount']}
          />
          <Form.DebugValues title={demoCopy[locale].values} />
          <Form.Button.Submit>{copy.submit}</Form.Button.Submit>
        </Form>

        <SubmittedDataPreview data={result} />
      </Stack>
    </Box>
  )
}

export default function CalculatedDemoPage() {
  return (
    <DemoLocaleProvider>
      <CalculatedDemo />
    </DemoLocaleProvider>
  )
}
