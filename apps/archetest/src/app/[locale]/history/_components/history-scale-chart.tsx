'use client'

import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import { useFormatter, useTranslations } from 'next-intl'
import type { HistoryScalePoint } from '../../_lib/profile-history'

export function HistoryScaleChart({ rows, base, end, onSelectPoint, label, breakBefore }: {
  rows: readonly (HistoryScalePoint | null)[]
  base: number
  end: number
  onSelectPoint: (index: number) => void
  label: (row: HistoryScalePoint) => string
  breakBefore: (index: number) => boolean
}) {
  const t = useTranslations('history')
  const format = useFormatter()
  const points = rows.flatMap((row, index) => row ? [{ row, index }] : [])
  const first = points[0]?.row
  const latest = points.at(-1)?.row
  if (!first || !latest || points.length < 2) { return null }
  const startTime = first.completedAt.getTime()
  const duration = latest.completedAt.getTime() - startTime
  const pointX = (row: HistoryScalePoint) => duration ? 6 + 88 * (row.completedAt.getTime() - startTime) / duration : 50
  const pointY = (row: HistoryScalePoint) => 100 - row.score
  const percent = (score: number) => format.number(score / 100, { style: 'percent', maximumFractionDigits: 1 })
  const date = (value: Date) => format.dateTime(value, { dateStyle: 'medium' })
  const segments: HistoryScalePoint[][] = []
  for (const { row, index } of points) {
    if (!rows[index - 1] || breakBefore(index)) { segments.push([]) }
    segments[segments.length - 1].push(row)
  }

  return (
    <Box role="group" aria-label={t('chart')} pt={2}>
      <HStack align="stretch" gap={2} pe="22px" mb="2">
        <VStack justify="space-between" align="end" color="fg.muted" fontSize="xs" my="-2">
          {[100, 75, 50, 25, 0].map((score) => <Text key={score}>{percent(score)}</Text>)}
        </VStack>
        <Box position="relative" h={{ base: '154px', md: '216px' }} flex="1" minW={0} ms="14px" color="brand.fg">
          <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path
              d="M0 0H100 M0 25H100 M0 50H100 M0 75H100 M0 100H100"
              fill="none"
              stroke="currentColor"
              strokeOpacity={0.2}
              vectorEffect="non-scaling-stroke"
            />
            {points.filter(({ index }) => index === base || index === end).map(({ row }) => (
              <line
                key={row.id}
                x1={pointX(row)}
                x2={pointX(row)}
                y1="0"
                y2="100"
                stroke="currentColor"
                strokeDasharray="4 4"
                strokeOpacity={0.5}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {segments.filter((segment) => segment.length > 1).map((segment) => (
              <polyline
                key={segment[0].id}
                points={segment.map((row) => `${pointX(row)},${pointY(row)}`).join(' ')}
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {points.map(({ row, index }) => (
            <Box
              key={row.id}
              asChild
              display="grid"
              placeItems="center"
              position="absolute"
              left={pointX(row) + '%'}
              top={pointY(row) + '%'}
              transform="translate(-50%, -50%)"
              w="44px"
              h="44px"
              cursor="pointer"
              borderRadius="full"
              _focusVisible={{ outline: '2px solid', outlineColor: 'brand.fg', zIndex: 2 }}
              zIndex={index === base || index === end ? 1 : undefined}
            >
              <button
                type="button"
                aria-label={label(row)}
                aria-pressed={index === base || index === end}
                title={label(row)}
                onClick={() => onSelectPoint(index)}
              >
                <Box
                  asChild
                  boxSize="10px"
                  borderWidth="2px"
                  borderColor="brand.fg"
                  borderRadius={index === base ? 'sm' : 'full'}
                  bg={index === base || index === end ? 'brand.fg' : 'bg.surface'}
                >
                  <span />
                </Box>
              </button>
            </Box>
          ))}
        </Box>
      </HStack>
      <HStack justify="space-between" gap={2} mt={2} color="fg.muted" fontSize="xs">
        <Text>{date(first.completedAt)}</Text>
        <Text>{date(latest.completedAt)}</Text>
      </HStack>
    </Box>
  )
}
