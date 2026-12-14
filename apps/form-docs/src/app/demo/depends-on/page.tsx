'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Box, Heading, Stack, Text, VStack } from '@chakra-ui/react'
import { Form, FormDependsOn } from '@letar/forms'
import { z } from 'zod/v4'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const labels = {
  en: {
    heading: 'Cascading Fields (DependsOn)',
    description: 'Different form sections rendered based on a field value.',
    entityType: 'Entity Type',
    firstName: 'First Name',
    lastName: 'Last Name',
    companyName: 'Company Name',
    inn: 'INN',
    individual: 'Individual',
    company: 'Company',
    fallback: 'Select an entity type above',
  },
  ru: {
    heading: 'Зависимые поля (DependsOn)',
    description: 'Форма показывает разные поля в зависимости от выбранного типа клиента.',
    entityType: 'Тип клиента',
    firstName: 'Имя',
    lastName: 'Фамилия',
    companyName: 'Название компании',
    inn: 'ИНН',
    individual: 'Физическое лицо',
    company: 'Компания',
    fallback: 'Выберите тип клиента',
  },
}

function makeSchema(copy: typeof labels.en) {
  return z.object({
    entityType: z.string().meta({ ui: { title: copy.entityType } }),
    firstName: z
      .string()
      .optional()
      .meta({ ui: { title: copy.firstName } }),
    lastName: z
      .string()
      .optional()
      .meta({ ui: { title: copy.lastName } }),
    companyName: z
      .string()
      .optional()
      .meta({ ui: { title: copy.companyName } }),
    inn: z
      .string()
      .optional()
      .meta({ ui: { title: copy.inn } }),
  })
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

function DependsOnDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  return (
    <VStack gap={8} align="stretch" maxW="600px" mx="auto" py={8}>
      <Box>
        <Heading size="lg">{copy.heading}</Heading>
        <Text color="fg.muted" mt={2}>
          {copy.description}
        </Text>
      </Box>

      <Form
        schema={schemas[locale]}
        initialValue={{ entityType: '', firstName: '', lastName: '', companyName: '', inn: '' }}
        onSubmit={async () => {
          /* noop */
        }}
      >
        <Stack gap={4}>
          <Form.Field.Select
            name="entityType"
            label={copy.entityType}
            options={[
              { value: 'person', label: copy.individual },
              { value: 'company', label: copy.company },
            ]}
          />

          <FormDependsOn
            field="entityType"
            cases={{
              person: (
                <Stack gap={4}>
                  <Form.Field.String name="firstName" label={copy.firstName} />
                  <Form.Field.String name="lastName" label={copy.lastName} />
                </Stack>
              ),
              company: (
                <Stack gap={4}>
                  <Form.Field.String name="companyName" label={copy.companyName} />
                  <Form.Field.String name="inn" label={copy.inn} />
                </Stack>
              ),
            }}
            fallback={<Text color="fg.muted">{copy.fallback}</Text>}
          />

          <Form.DebugValues title={demoCopy[locale].values} />
          <Form.Button.Submit>{demoCopy[locale].submit}</Form.Button.Submit>
        </Stack>
      </Form>
    </VStack>
  )
}

export default function DependsOnDemoPage() {
  return (
    <DemoLocaleProvider>
      <DependsOnDemo />
    </DemoLocaleProvider>
  )
}
