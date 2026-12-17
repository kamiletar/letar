'use client'

import { Box, Heading, HStack, Icon, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { useId, useState } from 'react'
import { LuArrowRight, LuChevronDown } from 'react-icons/lu'
import type { PersonalityTypeCode } from '../../_data/personality-types'
import { SCALE_GUIDE } from '../../_data/scale-guide'
import type { HistoryScalePoint } from '../../_lib/profile-history'
import { HistoryScaleChart } from './history-scale-chart'

export function HistorySelect({ label, value, onChange, options }: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
}) {
  const id = useId()
  return (
    <VStack align="stretch" gap={1} minW={0}>
      <Text asChild fontSize="sm" color="fg.muted">
        <label htmlFor={id}>{label}</label>
      </Text>
      <Box position="relative">
        <Box
          asChild
          appearance="none"
          w="full"
          minH="44px"
          borderWidth="1px"
          borderRadius="md"
          bg="bg"
          ps={3}
          pe={8}
          fontSize="sm"
        >
          <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
            {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </Box>
        <Icon position="absolute" insetInlineEnd={3} top="50%" translate="0 -50%" pointerEvents="none" color="fg.muted">
          <LuChevronDown aria-hidden />
        </Icon>
      </Box>
    </VStack>
  )
}

export function ProfileComparison({ rows, code }: { rows: HistoryScalePoint[]; code: PersonalityTypeCode }) {
  const lang = useLocale() === 'ru' ? 'ru' : 'en'
  const t = useTranslations('history')
  const format = useFormatter()
  const [baseId, setBaseId] = useState(rows.at(-2)?.id)
  const [endId, setEndId] = useState(rows.at(-1)?.id)
  const base = Math.max(0, rows.findIndex((row) => row.id === baseId))
  const end = Math.max(0, rows.findIndex((row) => row.id === endId))
  const earlier = rows[base]!
  const later = rows[end]!
  const latest = rows.at(-1)
  if (!latest) { return null }
  const percent = (score: number) => format.number(score / 100, { style: 'percent', maximumFractionDigits: 1 })
  const date = (value: Date) => format.dateTime(value, { dateStyle: 'medium' })
  const label = (row: HistoryScalePoint) =>
    format.dateTime(row.completedAt, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }) + ' · ' + percent(row.score) + ' · ' + t('answers', { count: row.relevantCount })

  function chooseBase(index: number) {
    if (index < 0 || index >= rows.length - 1) { return }
    setBaseId(rows[index]?.id)
    setEndId(rows[Math.max(index + 1, end)]?.id)
  }

  function chooseEnd(index: number) {
    if (index < 1 || index >= rows.length) { return }
    setEndId(rows[index]?.id)
    setBaseId(rows[Math.min(index - 1, base)]?.id)
  }

  return (
    <VStack align="stretch" gap={5}>
      <Box bg="bg.subtle" borderRadius="xl" p={{ base: 4, md: 6 }}>
        <HStack justify="space-between" align="start" flexWrap="wrap" gap={4} mb={rows.length > 1 ? 6 : 3}>
          <VStack align="start" gap={1}>
            <Text fontSize="sm" fontWeight="semibold" color="brand.fg">{t('latestScore')}</Text>
            <Text
              textStyle={{ base: '4xl', md: '5xl' }}
              lineHeight="1"
              fontWeight="semibold"
              fontVariantNumeric="tabular-nums"
            >
              {percent(latest.score)}
            </Text>
            <Text color="fg.muted" fontSize="sm">
              {date(latest.completedAt)} · {t('answers', { count: latest.relevantCount })}
            </Text>
          </VStack>
          {rows.length > 1 && (
            <VStack gap={1} align={{ base: 'start', sm: 'end' }} role="status">
              <Text fontSize="sm" color="fg.muted">{t('difference')}</Text>
              <Text fontWeight="semibold" textStyle="2xl" fontVariantNumeric="tabular-nums">
                {t('points', {
                  value: format.number(Number((later.score - earlier.score).toFixed(1)), { signDisplay: 'exceptZero' }),
                })}
              </Text>
              <HStack gap={2} fontSize="sm">
                <Text>{percent(earlier.score)}</Text>
                <LuArrowRight aria-hidden />
                <Text>{percent(later.score)}</Text>
              </HStack>
            </VStack>
          )}
        </HStack>
        {rows.length === 1
          ? <Text fontSize="sm" color="fg.muted">{t('onePoint')}</Text>
          : (
            <HistoryScaleChart
              rows={rows}
              base={base}
              end={end}
              onSelectPoint={(index) => index < end ? chooseBase(index) : chooseEnd(index)}
              label={label}
            />
          )}
      </Box>
      {rows.length > 1 && (
        <VStack align="stretch" gap={3}>
          <Box>
            <Heading asChild size="md">
              <h3>{t('compare')}</h3>
            </Heading>
            <Text color="fg.muted" fontSize="sm">{t('compareHint')}</Text>
          </Box>
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap={3}>
            <HistorySelect
              label={t('earlier')}
              value={earlier.id}
              onChange={(id) => chooseBase(rows.findIndex((row) => row.id === id))}
              options={rows.slice(0, -1).map((row) => ({ value: row.id, label: label(row) }))}
            />
            <HistorySelect
              label={t('later')}
              value={later.id}
              onChange={(id) => chooseEnd(rows.findIndex((row) => row.id === id))}
              options={rows.slice(1).map((row) => ({ value: row.id, label: label(row) }))}
            />
          </SimpleGrid>
          <Box borderInlineStartWidth="3px" borderColor="brand.fg" ps="4" my="3" maxW="68ch">
            <Heading asChild size="lg">
              <h3>{t('observe')}</h3>
            </Heading>
            <Text role="note" mt="2" color="fg.muted">
              {later.relevantCount > earlier.relevantCount
                ? t('added', { count: later.relevantCount - earlier.relevantCount })
                : t('sameCount')}
            </Text>
            <Text mt="3">{t('cue')} {SCALE_GUIDE[code][lang][0]}</Text>
            <Text mt="2" fontWeight="medium">{t('prompt')}</Text>
          </Box>
        </VStack>
      )}
    </VStack>
  )
}
