'use client'

import { Header } from '@/components/layout'
import { Box } from '@chakra-ui/react'
import { TestEncodingContent } from './content'

export const dynamic = 'force-dynamic'

export default function TestEncodingPage() {
  return (
    <Box minH="100vh" bg="bg" color="fg">
      <Header title="Тестирование профилей" />
      <TestEncodingContent />
    </Box>
  )
}
