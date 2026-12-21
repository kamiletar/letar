'use client'

import { Box, Heading, Icon, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { useId, useState } from 'react'
import { LuChevronDown } from 'react-icons/lu'
import { type PersonalityTypeCode, STATE_CODES } from '../../_data/personality-types'
import { SCALE_GUIDE } from '../../_data/scale-guide'
import {
  getHistoryComparison,
  getHistoryScalePoint,
  type HistoryScalePoint,
  type ProfileHistorySnapshot,
} from '../../_lib/profile-history'
import { HistoryCaption } from './history-caption'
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

export function ProfileComparison({ snapshots, code, selectedIndex }: {
  snapshots: readonly ProfileHistorySnapshot[]
  code: PersonalityTypeCode
  selectedIndex: number
}) {
  const lang = useLocale() === 'ru' ? 'ru' : 'en'
  const t = useTranslations('history')
  const format = useFormatter()
  const [baseIndex, setBaseIndex] = useState<number>()
  const [end, setEnd] = useState(selectedIndex)
  const dayKey = (date: Date) => format.dateTime(date, { dateStyle: 'medium' })
  const comparison = getHistoryComparison(snapshots, code, end, dayKey, baseIndex)
  const { base, reason } = comparison
  const rows = snapshots.map((snapshot) => getHistoryScalePoint(snapshot, code))
  const measured = rows.filter(Boolean).length
  const period = STATE_CODES.includes(code)
  const percent = (score: number) => format.number(score / 100, { style: 'percent', maximumFractionDigits: 1 })
  const dateTime = (date: Date) => format.dateTime(date, { dateStyle: 'medium', timeStyle: 'short' })
  const answersLabel = (count: number) => t('answers', { count }).replace(' ', '\u00a0')
  const label = (row: HistoryScalePoint) =>
    t('recentPoint', {
      date: dateTime(row.completedAt),
      score: percent(row.score),
      answers: answersLabel(row.relevantCount),
    })
  const missing = lang === 'ru' ? 'Нет оценки' : 'No score'
  const options = snapshots.map(({ id, completedAt, profile }, index) => {
    const point = rows[index]
    const count = profile?.relevantCounts[code]
    const answers = count !== undefined && Number.isInteger(count) && count >= 0 ? ' · ' + answersLabel(count) : ''
    const caption = point ? label(point) : dateTime(completedAt) + ' · ' + missing + answers
    return { value: id, label: dateTime(completedAt), caption }
  })
  const selected = options[end]
  if (!selected) { return null }

  function chooseBase(id: string) {
    const index = snapshots.findIndex((row) => row.id === id)
    if (index < 0 || index >= rows.length - 1) { return }
    setBaseIndex(index)
    setEnd(Math.max(index + 1, end))
  }

  function chooseEnd(index: number) {
    if (index < 0 || index >= rows.length) { return }
    setEnd(index)
    setBaseIndex(undefined)
  }

  return (
    <VStack align="stretch" gap={5} minW={0}>
      <Box bg="bg.subtle" borderRadius="xl" p={{ base: 4, md: 6 }} data-horizon="auto">
        {measured < 2
          ? <Text fontSize="sm" color="fg.muted">{t(measured ? 'onePoint' : 'notEnoughAnswers')}</Text>
          : (
            <HistoryScaleChart
              rows={rows}
              base={base}
              end={end}
              onSelectPoint={chooseEnd}
              breakBefore={(index) =>
                getHistoryComparison(snapshots, code, index, dayKey, index - 1).reason !== 'compared'}
              label={label}
            />
          )}
        <HistoryCaption
          comparison={comparison}
          labels={base < 0 ? [selected] : [options[base], selected]}
          period={period}
        />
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
              value={options[base]?.value ?? ''}
              onChange={chooseBase}
              options={base < 0 ? [{ value: '', label: '—' }, ...options.slice(0, -1)] : options.slice(0, -1)}
            />
            <HistorySelect
              label={t('later')}
              value={selected.value}
              onChange={(id) => chooseEnd(snapshots.findIndex((row) => row.id === id))}
              options={end === 0 ? options : options.slice(1)}
            />
          </SimpleGrid>
          {reason === 'compared' && !period && (
            <Box borderInlineStartWidth="3px" borderColor="brand.fg" ps="4" my="3" maxW="68ch">
              <Heading asChild size="lg">
                <h3>{t('observe')}</h3>
              </Heading>
              <Text mt="3">{t('cue')} {SCALE_GUIDE[code][lang][0]}</Text>
              <Text mt="2" fontWeight="medium">{t('prompt')}</Text>
            </Box>
          )}
        </VStack>
      )}
    </VStack>
  )
}
