'use client'

import { Header } from '@/components/layout'
import { Box } from '@chakra-ui/react'
import { ImportRutrackerContent } from './content'

export const dynamic = 'force-dynamic'

export default function ImportRutrackerPage() {
  return (
    <Box>
      <Header title="Импорт из Rutracker" />
      <ImportRutrackerContent />
    </Box>
  )
}
