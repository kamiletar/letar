'use client'

import { Nav } from '@/components/nav'
import { system } from '@/theme'
import { Box } from '@chakra-ui/react'
import { ColorModeProvider, RootChakraProvider } from '@letar/chakra-provider'
import { EmotionRegistry } from '@letar/chakra-provider/next'
import { FormI18nProvider } from '@letar/forms'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <EmotionRegistry>
      <RootChakraProvider value={system}>
        <ColorModeProvider>
          <FormI18nProvider locale="en">
            <Nav />
            <Box as="main" ml={{ base: 0, md: '240px' }} p={{ base: 4, md: 8 }} maxW="800px">
              {children}
            </Box>
          </FormI18nProvider>
        </ColorModeProvider>
      </RootChakraProvider>
    </EmotionRegistry>
  )
}
