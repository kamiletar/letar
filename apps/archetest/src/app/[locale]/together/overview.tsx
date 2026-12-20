'use client'
import { Box, Grid, Text } from '@chakra-ui/react'
import { useCopy } from './ui'
export function Duo({ host, name, first, second }: { host: boolean; name: string; first: string; second: string }) {
  const { tr } = useCopy()
  return (
    <Grid gap="3" templateColumns={{ base: '1fr', md: '1fr 1fr' }}>
      {[first, second].map((step, i) => {
        const teal = host === (i === 0)
        return (
          <Box
            key={i}
            p="4"
            borderRadius="xl"
            bg={teal ? 'teal.subtle' : 'orange.subtle'}
            color={teal ? 'teal.fg' : 'orange.fg'}
          >
            <Text fontWeight="bold" mb="1">{i === 0 ? tr('Вы', 'You') : name}</Text>
            <Text lineHeight="tall">{step}</Text>
          </Box>
        )
      })}
    </Grid>
  )
}
