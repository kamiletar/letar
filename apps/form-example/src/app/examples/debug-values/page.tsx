'use client'

import { PageH1 } from '@/components/page-h1'
import { Box, Heading, Stack, Table, Text, VStack } from '@chakra-ui/react'
import { Form, useDeclarativeForm } from '@letar/forms'
import { FormDebugJsonView } from '@letar/forms/debug'
import { z } from 'zod/v4'

const Schema = z.object({
  title: z.string().trim().min(1, 'Введите название').meta({ ui: { title: 'Название', placeholder: 'Введите...' } }),
  price: z.number().meta({ ui: { title: 'Цена' } }),
  active: z.boolean().meta({ ui: { title: 'Активен' } }),
  tags: z.array(z.string()),
})

const inspectedFields = ['title', 'price'] as const
const fieldLabels = { title: 'Название', price: 'Цена' }

function errorText(error: unknown): string {
  if (typeof error === 'object' && error && 'message' in error && typeof error.message === 'string') {
    return error.message
  }
  return typeof error === 'string' ? error : 'Ошибка проверки'
}

type InspectorState = {
  values: Partial<Record<typeof inspectedFields[number], unknown>>
  fieldMeta: Partial<
    Record<typeof inspectedFields[number], { errors: unknown[]; isDirty: boolean; isTouched: boolean }>
  >
  isSubmitting: boolean
  isSubmitSuccessful: boolean
  isValid: boolean
  submissionAttempts: number
}

function FormStateInspector() {
  const { form } = useDeclarativeForm()
  return (
    <Stack gap={2}>
      <Heading size="sm">Состояние этой формы</Heading>
      <form.Subscribe
        selector={(state: InspectorState) => ({
          values: state.values,
          fieldMeta: state.fieldMeta,
          isSubmitting: state.isSubmitting,
          isSubmitSuccessful: state.isSubmitSuccessful,
          isValid: state.isValid,
          submissionAttempts: state.submissionAttempts,
        })}
      >
        {({ values, fieldMeta, isSubmitting, isSubmitSuccessful, isValid, submissionAttempts }: InspectorState) => (
          <>
            <Text role="status" fontSize="sm">
              {isSubmitting
                ? 'Отправка…'
                : isSubmitSuccessful && isValid
                ? 'Демо отправлено'
                : submissionAttempts && !isValid
                ? 'Проверьте поля'
                : 'Ожидает отправки'}
            </Text>
            <Table.ScrollArea tabIndex={0} aria-label="Состояние полей">
              <Table.Root size="sm" variant="outline">
                <Table.Header>
                  <Table.Row>
                    {['Поле', 'Значение', 'Ошибки', 'Изменено', 'Посещено'].map((column) => (
                      <Table.ColumnHeader key={column}>{column}</Table.ColumnHeader>
                    ))}
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {inspectedFields.map((name) => {
                    const meta = fieldMeta[name]
                    return (
                      <Table.Row key={name}>
                        <Table.Cell asChild>
                          <th scope="row">{fieldLabels[name]}</th>
                        </Table.Cell>
                        <Table.Cell>{JSON.stringify(values[name])}</Table.Cell>
                        <Table.Cell>{meta?.errors.map(errorText).join(', ') || '—'}</Table.Cell>
                        <Table.Cell>{meta?.isDirty ? 'Да' : 'Нет'}</Table.Cell>
                        <Table.Cell>{meta?.isTouched ? 'Да' : 'Нет'}</Table.Cell>
                      </Table.Row>
                    )
                  })}
                </Table.Body>
              </Table.Root>
            </Table.ScrollArea>
          </>
        )}
      </form.Subscribe>
    </Stack>
  )
}

export default function DebugValuesExamplePage() {
  return (
    <VStack gap={8} align="stretch" maxW="600px" mx="auto" py={8}>
      <Box>
        <PageH1 size="lg">Debug Values</PageH1>
        <Text color="fg.muted" mt={2}>
          Значения формы в реальном времени: простой JSON в ядре и интерактивное дерево из @letar/forms/debug. Скрыты в
          production.
        </Text>
      </Box>

      <Form
        schema={Schema}
        initialValue={{ title: 'Товар', price: 100, active: true, tags: ['новинка'] }}
        onSubmit={async () => {
          await new Promise((resolve) => setTimeout(resolve, 750))
        }}
      >
        <Stack gap={4}>
          <Form.Field.String name="title" />
          <Form.Field.Number name="price" />
          <Form.Field.Switch name="active" label="Активен" />
          <FormStateInspector />
          <Form.DebugValues title="Значения формы" />
          {/* Интерактивное дерево с раскрытием и темой — отдельный подпуть @letar/forms/debug */}
          <FormDebugJsonView title="Дерево значений" collapsed={2} />
          <Form.Button.Submit>Сохранить</Form.Button.Submit>
        </Stack>
      </Form>
    </VStack>
  )
}
