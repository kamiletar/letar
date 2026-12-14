'use client'

import { Box, Heading, Stack, Text, VStack } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { FormDebugJsonView } from '@letar/forms/debug'
import { useMemo, useState } from 'react'
import { z } from 'zod/v4'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const buildSchema = (ru: boolean) =>
  z.object({
    name: z.string().meta({ ui: { title: (ru ? 'Имя' : 'Name'), placeholder: (ru ? 'Введите имя' : 'Enter name') } }),
    age: z.number().meta({ ui: { title: (ru ? 'Возраст' : 'Age') } }),
    tags: z.array(z.string()).meta({ ui: { title: (ru ? 'Метки' : 'Tags') } }),
    address: z.object({
      city: z.string().meta({ ui: { title: (ru ? 'Город' : 'City') } }),
      zip: z.string().meta({ ui: { title: (ru ? 'Индекс' : 'ZIP') } }),
    }),
  })

export default function DebugValuesDemoPage() {
  return (
    <DemoLocaleProvider>
      <Demo />
    </DemoLocaleProvider>
  )
}

function Demo() {
  const [saved, setSaved] = useState(false)
  const ru = useDemoLocale() === 'ru'

  const Schema = useMemo(() => buildSchema(ru), [ru])

  return (
    <>
      <VStack gap={8} align="stretch" maxW="600px" mx="auto" py={8}>
        <Box>
          <Heading size="lg">{ru ? 'Значения формы' : 'Debug Values'}</Heading>
          <Text color="fg.muted" mt={2}>
            {ru
              ? 'Меняйте поля и следите за JSON. Дерево подключается из @letar/forms/debug.'
              : 'Edit the fields to see live JSON. The tree comes from @letar/forms/debug.'}
          </Text>
        </Box>

        <Form
          schema={Schema}
          initialValue={{ name: 'John', age: 25, tags: ['dev'], address: { city: 'Moscow', zip: '101000' } }}
          onSubmit={() => setSaved(true)}
        >
          <Stack gap={4}>
            <Form.Field.String name="name" />
            <Form.Field.Number name="age" />
            <Form.Group name="address">
              <Form.Field.String name="city" />
              <Form.Field.String name="zip" />
            </Form.Group>
            <Form.DebugValues showInProduction title={ru ? 'Текущие значения' : 'Live Values'} />
            {/* Интерактивное дерево с раскрытием и темой — отдельный подпуть @letar/forms/debug */}
            <FormDebugJsonView title={ru ? 'Интерактивное дерево' : 'Interactive tree'} collapsed={3} />
            <Form.Button.Submit>{ru ? 'Сохранить' : 'Save'}</Form.Button.Submit>
            <Text role="status">{saved ? (ru ? 'Проверено локально' : 'Checked locally') : ''}</Text>
          </Stack>
        </Form>
      </VStack>
    </>
  )
}
