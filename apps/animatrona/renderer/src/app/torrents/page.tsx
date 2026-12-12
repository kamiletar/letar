'use client'

import { Header } from '@/components/layout'
import { Box } from '@chakra-ui/react'
import { TorrentsContent } from './content'

export const dynamic = 'force-dynamic'

export default function TorrentsPage() {
  return (
    <Box>
      <Header title="Торренты" />
      <TorrentsContent />
    </Box>
  )
}
