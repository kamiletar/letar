'use client'

import { Nav } from '@/components/nav'
import { system } from '@/theme'
import { Box, Link } from '@chakra-ui/react'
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
            <Box asChild ml={{ base: 0, md: '240px' }} px={{ base: 4, md: 8 }} py={4} maxW="800px">
              <footer>
                <Link href="https://t.me/letar_family" variant="underline" fontSize="sm">
                  Telegram community
                </Link>
              </footer>
            </Box>
          </FormI18nProvider>
        </ColorModeProvider>
      </RootChakraProvider>
    </EmotionRegistry>
  )
}
