'use client'

import { Box, Button, Container, Grid, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { LuLightbulb, LuMessageCircle, LuTriangleAlert } from 'react-icons/lu'

const traits = ['direct', 'care', 'caution'] as const

export function HomeSituations() {
  const t = useTranslations('home')
  const [trait, setTrait] = useState<typeof traits[number]>('direct')

  return (
    <Box asChild bg="brand.50" _dark={{ bg: 'gray.800' }} scrollMarginTop="4">
      <section id="situations">
        <Container maxW="6xl" py={{ base: '10', md: '16' }}>
          <Heading asChild fontSize={{ base: '3xl', md: '4xl' }} lineHeight="1.15" letterSpacing="tight">
            <h2>{t('situations')}</h2>
          </Heading>
          <HStack gap="2" flexWrap="wrap" mt="6" mb={{ base: '6', md: '10' }}>
            {traits.map((item) => (
              <Button
                key={item}
                colorPalette="brand"
                variant={trait === item ? 'solid' : 'outline'}
                aria-pressed={trait === item}
                onClick={() => setTrait(item)}
                borderRadius="full"
                minH="44px"
                h="auto"
                py="2"
                whiteSpace="normal"
              >
                {t(`${item}.label`)}
              </Button>
            ))}
          </HStack>
          <Grid
            templateColumns={{ md: 'minmax(0, 2fr) minmax(0, 3fr)' }}
            gap={{ base: '6', md: '12' }}
            aria-live="polite"
            aria-atomic="true"
          >
            <Text
              color="brand.fg"
              fontFamily="Georgia, serif"
              fontSize={{ base: '3xl', md: '5xl' }}
              lineHeight="1.15"
              textWrap="balance"
            >
              {t(`${trait}.quote`)}
            </Text>
            <VStack align="stretch" gap="6">
              {([
                ['strength', LuMessageCircle, 'accent.fg'],
                ['trap', LuTriangleAlert, 'warning.fg'],
                ['practice', LuLightbulb, 'brand.fg'],
              ] as const).map(([key, Icon, color]) => (
                <HStack key={key} align="start" gap="4">
                  <Box color={color} mt="1">
                    <Icon size={22} aria-hidden />
                  </Box>
                  <Box>
                    <Heading asChild size="lg" mb="1">
                      <h3>{t(key === 'practice' ? 'tryIt' : key)}</h3>
                    </Heading>
                    <Text fontSize={{ md: 'lg' }}>{t(`${trait}.${key}`)}</Text>
                  </Box>
                </HStack>
              ))}
            </VStack>
          </Grid>
        </Container>
      </section>
    </Box>
  )
}
