'use client'

import { Box, Button, HStack, Text } from '@chakra-ui/react'
import { useFormatter, useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'
import { LuPause, LuPlay } from 'react-icons/lu'
import type { ProfileHistorySnapshot } from '../../_lib/profile-history'

export function HistoryTimeline({
  snapshots,
  selectedIndex,
  playing,
  onSelect,
  onTogglePlayback,
}: {
  snapshots: readonly Pick<ProfileHistorySnapshot, 'id' | 'completedAt'>[]
  selectedIndex: number
  playing: boolean
  onSelect: (index: number) => void
  onTogglePlayback: () => void
}) {
  const t = useTranslations('history')
  const format = useFormatter()
  const timeline = useRef<HTMLDivElement>(null)
  const activePoint = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const track = timeline.current
    const point = activePoint.current
    if (!track || !point) { return }
    const trackBounds = track.getBoundingClientRect()
    const pointBounds = point.getBoundingClientRect()
    track.scrollLeft += pointBounds.left - trackBounds.left - (track.clientWidth - pointBounds.width) / 2
  }, [selectedIndex])

  return (
    <Box bg="bg.subtle" borderRadius="xl" px={{ base: 3, md: 5 }} pt={3} pb={2}>
      <HStack justify="space-between" align="center" gap={3} mb={1}>
        <Text fontWeight="semibold">{t('timeline')}</Text>
        {snapshots.length > 1 && (
          <Button
            size="sm"
            variant="surface"
            colorPalette="brand"
            minH="44px"
            onClick={onTogglePlayback}
          >
            {playing ? <LuPause aria-hidden /> : <LuPlay aria-hidden />}
            {t(playing ? 'pause' : 'play')}
          </Button>
        )}
      </HStack>
      <HStack
        ref={timeline}
        role="group"
        aria-label={t('timeline')}
        gap={0}
        position="relative"
        overflowX="auto"
        align="stretch"
        pb={2}
      >
        {snapshots.map(({ id, completedAt }, index) => {
          const active = index === selectedIndex
          const shortDate = format.dateTime(completedAt, { day: 'numeric', month: 'short' })
          return (
            <Button
              key={id}
              ref={active ? activePoint : undefined}
              variant="plain"
              flexDirection="column"
              gap={2}
              color={active ? 'brand.fg' : 'fg.muted'}
              fontWeight={active ? 'bold' : 'medium'}
              flex="1 0 auto"
              minW="70px"
              minH="56px"
              px={2}
              position="relative"
              aria-pressed={active}
              aria-label={t('timelinePoint', {
                index: index + 1,
                date: format.dateTime(completedAt, { dateStyle: 'long', timeStyle: 'short' }),
              })}
              onClick={() => onSelect(index)}
            >
              {index < snapshots.length - 1 && (
                <Box
                  position="absolute"
                  w="full"
                  left="50%"
                  top="13px"
                  h="1px"
                  bg="border.emphasized"
                />
              )}
              <Box
                boxSize="12px"
                flexShrink={0}
                borderRadius="full"
                borderWidth="2px"
                borderColor={active ? 'brand.fg' : 'border.emphasized'}
                bg={active ? 'brand.fg' : 'bg.subtle'}
                zIndex={1}
              />
              <Text asChild fontSize="xs">
                <span>{shortDate}</span>
              </Text>
            </Button>
          )
        })}
      </HStack>
    </Box>
  )
}
