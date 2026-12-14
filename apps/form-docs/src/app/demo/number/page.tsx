'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Heading, Stack } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const labels = {
  en: {
    quantity: 'Number',
    volume: 'Slider (0-100)',
    price: 'Currency ($)',
    kopecks: 'Currency, minorUnitScale=100 (kopecks to rubles)',
    rating: 'Rating (1-5)',
    heading: 'Number Fields',
    volumeMin: 'Volume must be at least 0.',
    volumeMax: 'Volume must be at most 100.',
    ratingMin: 'Rating must be at least 1.',
    ratingMax: 'Rating must be at most 5.',
    integer: 'Enter a whole number.',
  },
  ru: {
    quantity: 'Число',
    volume: 'Ползунок (0–100)',
    price: 'Валюта ($)',
    kopecks: 'Валюта, minorUnitScale=100 (копейки → рубли)',
    rating: 'Оценка (1–5)',
    heading: 'Числовые поля',
    volumeMin: 'Громкость должна быть не меньше 0.',
    volumeMax: 'Громкость должна быть не больше 100.',
    ratingMin: 'Оценка должна быть не ниже 1.',
    ratingMax: 'Оценка должна быть не выше 5.',
    integer: 'Введите целое число.',
  },
}

function makeSchema(copy: typeof labels.en) {
  return z.object({
    quantity: z.number().meta({ ui: { title: copy.quantity } }),
    volume: z
      .number()
      .min(0, copy.volumeMin)
      .max(100, copy.volumeMax)
      .meta({ ui: { title: copy.volume } }),
    price: z.number().meta({ ui: { title: copy.price } }),
    priceKopecks: z.number().int(copy.integer).meta({ ui: { title: copy.kopecks } }),
    rating: z
      .number()
      .min(1, copy.ratingMin)
      .max(5, copy.ratingMax)
      .meta({ ui: { title: copy.rating } }),
  })
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

function NumberDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <Form
      schema={schemas[locale]}
      initialValue={{ quantity: 1, volume: 50, price: 0, priceKopecks: 15000, rating: 3 }}
      onSubmit={(data) => setSubmitted(data)}
    >
      <Stack gap={4}>
        <Heading size="sm">{copy.heading}</Heading>
        <Form.Field.Number name="quantity" />
        <Form.Field.Slider name="volume" />
        <Form.Field.Currency name="price" />
        <Form.Field.Currency name="priceKopecks" minorUnitScale={100} />
        <Form.Field.Rating name="rating" />
        <Form.DebugValues title={demoCopy[locale].values} showInProduction />
        <Form.Button.Submit>{demoCopy[locale].submit}</Form.Button.Submit>
        <SubmittedDataPreview data={submitted} />
      </Stack>
    </Form>
  )
}

export default function NumberDemoPage() {
  return (
    <DemoLocaleProvider>
      <NumberDemo />
    </DemoLocaleProvider>
  )
}
