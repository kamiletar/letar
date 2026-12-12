'use client'

import { Box } from '@chakra-ui/react'
import { Suspense } from 'react'
import { ImportCidContentEmbedded } from './content'

export const dynamic = 'force-dynamic'

export default function ImportCidPage() {
  return (
    <Suspense fallback={<Box minH="100vh" bg="bg" />}>
      <ImportCidContentEmbedded />
    </Suspense>
  )
}
