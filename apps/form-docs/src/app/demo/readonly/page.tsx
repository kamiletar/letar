'use client'

import { Box, Heading, Text, VStack } from '@chakra-ui/react'
import { FormReadOnlyView } from '@letar/forms'
import { useMemo } from 'react'
import { z } from 'zod/v4'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const buildSchema = (ru: boolean) =>
  z.object({
    name: z.string().meta({ ui: { title: (ru ? 'Имя' : 'Name') } }),
    email: z.string().meta({ ui: { title: (ru ? 'Электронная почта' : 'Email') } }),
    role: z.string().meta({ ui: { title: (ru ? 'Роль' : 'Role') } }),
    isActive: z.boolean().meta({ ui: { title: (ru ? 'Активен' : 'Active') } }),
  })

const sampleData = {
  name: 'John Smith',
  email: 'john@example.com',
  role: 'Administrator',
  isActive: true,
}

export default function ReadOnlyDemoPage() {
  return (
    <DemoLocaleProvider>
      <Demo />
    </DemoLocaleProvider>
  )
}

function Demo() {
  const ru = useDemoLocale() === 'ru'

  const UserSchema = useMemo(() => buildSchema(ru), [ru])

  return (
    <>
      <VStack gap={8} align="stretch" maxW="600px" mx="auto" py={8}>
        <Box>
          <Heading size="lg">{ru ? 'Просмотр данных' : 'ReadOnly View'}</Heading>
          <Text color="fg.muted" mt={2}>
            {ru
              ? 'FormReadOnlyView показывает данные без редактирования. Подписи берутся из Zod .meta().'
              : 'FormReadOnlyView renders form data as read-only text. Labels come from Zod .meta().'}
          </Text>
        </Box>

        <Box p={6} borderWidth="1px" borderRadius="lg">
          <Heading size="md" mb={4}>{ru ? 'Обычный вид' : 'Default'}</Heading>
          <FormReadOnlyView data={sampleData} schema={UserSchema} />
        </Box>

        <details>
          <summary style={{ cursor: 'pointer' }}>{ru ? 'Подробнее' : 'Details'}</summary>
          <Box p={6} borderWidth="1px" borderRadius="lg">
            <Heading size="md" mb={4}>{ru ? 'Компактный вид' : 'Compact'}</Heading>
            <FormReadOnlyView data={sampleData} schema={UserSchema} compact />
          </Box>
        </details>
      </VStack>
    </>
  )
}
