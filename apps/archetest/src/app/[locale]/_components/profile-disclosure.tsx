'use client'

import { Box, Button, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { type ReactNode, type RefObject, useRef } from 'react'

interface ProfileDisclosureProps {
  compact: boolean
  practiceHeading?: RefObject<HTMLHeadingElement | null>
  children: ReactNode
}

export function ProfileDisclosure({ compact, practiceHeading, children }: ProfileDisclosureProps) {
  const t = useTranslations('profileDetails')
  const details = useRef<HTMLDetailsElement>(null)
  const summary = useRef<HTMLElement>(null)

  if (!compact) { return children }

  return (
    <Box>
      {practiceHeading && (
        <Button
          variant="plain"
          size="sm"
          minH="44px"
          px="0"
          onClick={() => {
            if (!details.current || !practiceHeading.current) { return }
            details.current.open = true
            practiceHeading.current.focus()
          }}
        >
          {t('goToPractice')}
        </Button>
      )}
      <Box
        as="details"
        ref={details}
        onToggle={() => {
          if (!details.current?.open) { summary.current?.focus() }
        }}
      >
        <Box
          as="summary"
          ref={summary}
          display="list-item"
          minH="44px"
          py="3"
          fontSize="sm"
          fontWeight="semibold"
          cursor="pointer"
          _focusVisible={{ outline: 'solid 2px', outlineColor: 'brand.fg', outlineOffset: '2px' }}
        >
          {t('disclosure')}
        </Box>
        <VStack align="stretch" gap="5">
          {children}
          <Button
            variant="plain"
            size="sm"
            minH="44px"
            alignSelf="start"
            onClick={() => {
              if (!details.current) { return }
              details.current.open = false
              summary.current?.focus()
            }}
          >
            {t('collapseDetails')}
          </Button>
        </VStack>
      </Box>
    </Box>
  )
}
