'use client'

import { Header } from '@/components/layout'
import { Box } from '@chakra-ui/react'
import { TranscodeContent } from './content'

export default function TranscodePage() {
  return (
    <Box minH="100vh" bg="bg">
      <Header title="Очередь кодирования" />
      <TranscodeContent />
    </Box>
  )
}
