'use client'

import { Box, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import { FormSkeleton } from '@letar/forms'
import { useMemo } from 'react'
import { z } from 'zod/v4'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const buildSchema = (ru: boolean) =>
  z.object({
    name: z.string().meta({ ui: { title: (ru ? 'Имя' : 'Name') } }),
    description: z.string().meta({ ui: { title: (ru ? 'Описание' : 'Description') } }),
    price: z.number().meta({ ui: { title: (ru ? 'Цена' : 'Price') } }),
    category: z.string().meta({ ui: { title: (ru ? 'Категория' : 'Category') } }),
    isActive: z.boolean().meta({ ui: { title: (ru ? 'Активен' : 'Active') } }),
  })

export default function SkeletonDemoPage() {
  return (
    <DemoLocaleProvider>
      <Demo />
    </DemoLocaleProvider>
  )
}

function Demo() {
  const ru = useDemoLocale() === 'ru'

  const ProductSchema = useMemo(() => buildSchema(ru), [ru])

  return (
    <>
      <VStack gap={8} align="stretch" maxW="800px" mx="auto" py={8}>
        <Box>
          <Heading size="lg">{ru ? 'Загрузка формы' : 'Form Skeleton'}</Heading>
          <Text color="fg.muted" mt={2}>
            {ru ? 'Так выглядит форма во время загрузки данных.' : 'Loading state while form data is being fetched.'}
          </Text>
        </Box>

        <HStack flexDirection={{ base: 'column', md: 'row' }} gap={8} align="start">
          <Box flex={1} p={6} borderWidth="1px" borderRadius="lg">
            <Heading size="sm" mb={4}>{ru ? 'Из схемы Zod (5 полей)' : 'From Zod Schema (5 fields)'}</Heading>
            <FormSkeleton fields={ProductSchema} />
          </Box>

          <details>
            <summary style={{ cursor: 'pointer' }}>{ru ? 'Подробнее' : 'Details'}</summary>
            <Box flex={1} p={6} borderWidth="1px" borderRadius="lg">
              <Heading size="sm" mb={4}>{ru ? 'По числу полей (3)' : 'Field Count: 3'}</Heading>
              <FormSkeleton fields={3} showSubmit />
            </Box>
          </details>
        </HStack>
      </VStack>
    </>
  )
}
