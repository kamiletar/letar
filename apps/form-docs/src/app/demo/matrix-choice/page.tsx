'use client'

import { Box, Heading, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const labels = {
  en: {
    heading: 'MatrixChoice Demo',
    description:
      'Survey-style matrix with rows (questions) and columns (answers). Supports radio, checkbox, and rating variants.',
    feedback: 'Customer Feedback',
    matrix: 'Rate our service',
    speed: 'Delivery Speed',
    quality: 'Product Quality',
    support: 'Customer Support',
    price: 'Price / Value',
    poor: 'Poor',
    fair: 'Fair',
    good: 'Good',
    veryGood: 'Very Good',
    excellent: 'Excellent',
    submit: 'Submit Feedback',
  },
  ru: {
    heading: 'Опрос MatrixChoice',
    description:
      'Строки обозначают вопросы, столбцы — варианты ответов. MatrixChoice поддерживает одиночный выбор, флажки и рейтинг.',
    feedback: 'Отзывы клиентов',
    matrix: 'Оцените сервис',
    speed: 'Скорость доставки',
    quality: 'Качество товара',
    support: 'Поддержка',
    price: 'Соотношение цены и качества',
    poor: 'Плохо',
    fair: 'Приемлемо',
    good: 'Хорошо',
    veryGood: 'Очень хорошо',
    excellent: 'Отлично',
    submit: 'Отправить отзыв',
  },
}

function makeSchema(copy: typeof labels.en) {
  return z
    .object({
      feedback: z.record(z.string(), z.string()).meta({ ui: { title: copy.feedback } }),
    })
    .strip()
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

function MatrixChoiceDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [result, setResult] = useState<Record<string, unknown> | null>(null)

  return (
    <Box maxW="800px" mx="auto" py={8} px={4}>
      <Stack gap={6}>
        <Heading size="xl">{copy.heading}</Heading>
        <Text color="fg.muted">
          {copy.description}
        </Text>

        <Form
          schema={schemas[locale]}
          initialValue={{ feedback: {} }}
          onSubmit={(data) => setResult(data as Record<string, unknown>)}
        >
          <Form.Field.MatrixChoice
            name="feedback"
            label={copy.matrix}
            rows={[
              { value: 'speed', label: copy.speed },
              { value: 'quality', label: copy.quality },
              { value: 'support', label: copy.support },
              { value: 'price', label: copy.price },
            ]}
            columns={[
              { value: '1', label: copy.poor },
              { value: '2', label: copy.fair },
              { value: '3', label: copy.good },
              { value: '4', label: copy.veryGood },
              { value: '5', label: copy.excellent },
            ]}
            variant="radio"
          />
          <Form.Button.Submit>{copy.submit}</Form.Button.Submit>
        </Form>

        <SubmittedDataPreview data={result} />
      </Stack>
    </Box>
  )
}

export default function MatrixChoiceDemoPage() {
  return (
    <DemoLocaleProvider>
      <MatrixChoiceDemo />
    </DemoLocaleProvider>
  )
}
