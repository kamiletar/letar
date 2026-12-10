'use client'

import { Box, Button, Heading, HStack, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { useFormatter, useTranslations } from 'next-intl'
import { useId, useState } from 'react'
import { acceptDisclaimerAction } from '../../_actions/disclaimer.action'
import { beginScaleMeasurementAction, type getResultHistoryAction } from '../../_actions/result-history.action'
import { DisclaimerConsentCheckbox, DisclaimerSummary } from '../../_components/disclaimer-consent'
import { type MeasurementForm, MeasurementQuiz } from './measurement-quiz'

type History = NonNullable<Awaited<ReturnType<typeof getResultHistoryAction>>>
export type HistoryMeasurement = History['measurements'][number]

function HistorySelect({ label, value, onChange, options }: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string; disabled?: boolean }[]
}) {
  const id = useId()
  return (
    <VStack align="stretch" gap={1} minW={0}>
      <Text asChild fontSize="sm" color="fg.muted">
        <label htmlFor={id}>{label}</label>
      </Text>
      <Box
        asChild
        w="full"
        minH="44px"
        borderWidth="1px"
        borderColor="border"
        borderRadius="md"
        bg="bg.surface"
        color="fg"
        ps={2}
      >
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
          ))}
        </select>
      </Box>
    </VStack>
  )
}

function measurementTime(row: HistoryMeasurement) {
  return new Date(row.createdAt).getTime()
}

function MeasurementComparison({ rows }: { rows: HistoryMeasurement[] }) {
  const t = useTranslations('history')
  const format = useFormatter()
  const [baseId, setBaseId] = useState(rows.at(-2)?.id)
  const [endId, setEndId] = useState(rows.at(-1)?.id)
  const base = rows.findIndex((row) => row.id === baseId)
  const end = rows.findIndex((row) => row.id === endId)
  const earlier = rows[base]!
  const later = rows[end]!
  const latest = rows.at(-1)!
  const startTime = measurementTime(rows[0]!)
  const duration = measurementTime(latest) - startTime
  const percent = (score: number) => format.number(score / 100, { style: 'percent', maximumFractionDigits: 1 })
  const date = (value: Date) => format.dateTime(value, { dateStyle: 'medium' })
  const pointX = (row: HistoryMeasurement) => duration ? 6 + 88 * (measurementTime(row) - startTime) / duration : 50
  const pointY = (row: HistoryMeasurement) => 100 - row.score
  const label = (row: HistoryMeasurement) =>
    format.dateTime(row.createdAt, {
      dateStyle: 'medium',
      timeStyle: 'medium',
    }) + ' · ' + percent(row.score)

  function chooseBase(index: number) {
    setBaseId(rows[index]?.id)
    setEndId(rows[Math.max(index + 1, end)]?.id)
  }

  function chooseEnd(index: number) {
    setEndId(rows[index]?.id)
    setBaseId(rows[Math.min(index - 1, base)]?.id)
  }

  return (
    <VStack align="stretch" gap={4}>
      <Box bg="brand.subtle" borderRadius="lg" p={{ base: 3, md: 5 }}>
        <HStack justify="space-between" align="start" mb={4}>
          <VStack align="start" gap={1}>
            <Heading size="md">{t('measurements')}</Heading>
            <Text color="fg.muted" fontSize="sm">{t('sameQuestions')}</Text>
          </VStack>
          <VStack gap={1} align="end" textAlign="end" flexShrink={0}>
            <Heading size="xl">{percent(latest.score)}</Heading>
            <Text color="fg.muted" fontSize="sm">{date(latest.createdAt)}</Text>
          </VStack>
        </HStack>
        {rows.length === 1
          ? <Text fontSize="sm" color="fg.muted">{t('oneMeasurement')}</Text>
          : (
            <Box role="group" aria-label={t('chart')} pt={2}>
              <HStack align="stretch" gap={2}>
                <VStack justify="space-between" align="end" color="fg.muted" fontSize="xs" my="-2">
                  {[100, 75, 50, 25, 0].map((score) => <Text key={score}>{percent(score)}</Text>)}
                </VStack>
                <Box position="relative" h={{ base: '132px', md: '172px' }} flex="1" color="brand.fg">
                  <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                    <path
                      d="M0 0H100 M0 25H100 M0 50H100 M0 75H100 M0 100H100"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity={0.2}
                      vectorEffect="non-scaling-stroke"
                    />
                    {[earlier, later].map((row) => (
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
                    <polyline
                      points={rows.map((row) => `${pointX(row)},${pointY(row)}`).join(' ')}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                  {rows.map((row, index) => (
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
                      h="36px"
                      cursor="pointer"
                      zIndex={index === base || index === end ? 1 : undefined}
                    >
                      <button
                        type="button"
                        aria-label={label(row)}
                        aria-pressed={index === base || index === end}
                        title={label(row)}
                        onClick={() => index < end ? chooseBase(index) : chooseEnd(index)}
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
                <Text>{date(rows[0]!.createdAt)}</Text>
                <Text>{date(latest.createdAt)}</Text>
              </HStack>
            </Box>
          )}
      </Box>
      {rows.length > 1 && (
        <VStack align="stretch" gap={2}>
          <Heading size="md">{t('compare')}</Heading>
          <SimpleGrid columns={{ base: 1, sm: 2, md: 3 }} gap={3} alignItems="end">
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
            <Box aria-live="polite">
              <Text fontSize="sm" color="fg.muted">{t('difference')}</Text>
              <HStack gap={3}>
                <Text fontWeight="bold">
                  {t('points', {
                    value: format.number(Number((later.score - earlier.score).toFixed(1)), {
                      signDisplay: 'exceptZero',
                    }),
                  })}
                </Text>
                <Text>{percent(earlier.score)} → {percent(later.score)}</Text>
              </HStack>
            </Box>
          </SimpleGrid>
        </VStack>
      )}
    </VStack>
  )
}

export function ResultHistory({ data }: { data: History }) {
  const t = useTranslations('history')
  const format = useFormatter()
  const [view, setView] = useState<'changes' | 'portions'>('changes')
  const [measurements, setMeasurements] = useState(data.measurements)
  const [scaleCode, setScaleCode] = useState(data.measurements.at(-1)?.scale ?? data.scales[0]?.code)
  const [archive, setArchive] = useState<string | null>(null)
  const [form, setForm] = useState<MeasurementForm | null>(null)
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState(false)
  const [saved, setSaved] = useState(false)
  const [accepted, setAccepted] = useState(data.disclaimerAccepted)
  const scale = data.scales.find(({ code }) => code === scaleCode)
  const byScale = measurements.filter((row) => row.scale === scaleCode)
  const archives = [
    ...new Map(byScale.filter((row) => row.series !== scale?.series).map((row) => [row.series, row])).values(),
  ]
  const selectedSeries = archive ?? scale?.series ?? archives.at(-1)?.series
  const selected = byScale.filter(({ series }) => series === selectedSeries)

  async function start() {
    if (!scale?.series) {
      return
    }
    setStarting(true)
    setStartError(false)
    setSaved(false)
    try {
      if (!data.disclaimerAccepted) {
        await acceptDisclaimerAction()
      }
      const next = await beginScaleMeasurementAction(scale.code)
      if (next?.series === scale.series) {
        setForm(next)
      } else {
        setStartError(true)
      }
    } catch {
      setStartError(true)
    } finally {
      setStarting(false)
    }
  }

  if (form && scale) {
    return (
      <MeasurementQuiz
        form={form}
        label={scale.label}
        onCancel={() => setForm(null)}
        onSaved={(row) => {
          setMeasurements((previous) =>
            [...previous.filter(({ id }) => id !== row.id), row]
              .sort((a, b) => measurementTime(a) - measurementTime(b) || a.id.localeCompare(b.id))
          )
          setForm(null)
          setArchive(null)
          setSaved(true)
        }}
      />
    )
  }

  return (
    <VStack align="stretch" gap={4}>
      <HStack gap={2} borderBottomWidth="1px" borderColor="border" pb={2} aria-label={t('title')} role="group">
        {(['changes', 'portions'] as const).map((item) => (
          <Button
            key={item}
            variant={view === item ? 'subtle' : 'ghost'}
            colorPalette="brand"
            aria-pressed={view === item}
            disabled={starting}
            minH="44px"
            onClick={() => setView(item)}
          >
            {t(item)}
          </Button>
        ))}
      </HStack>
      {view === 'portions'
        ? (
          <VStack align="stretch" gap={2}>
            <Heading size="md">{t('completedPortions')}</Heading>
            <Text color="fg.muted">{t(data.portions.length ? 'portionHint' : 'noPortions')}</Text>
            <Box asChild listStyleType="none">
              <ul>
                {data.portions.map((row) => (
                  <HStack
                    asChild
                    key={row.id}
                    justify="space-between"
                    py={3}
                    gap={2}
                    borderBottomWidth="1px"
                    borderColor="border"
                  >
                    <li>
                      <Text>
                        {row.completedAt && format.dateTime(row.completedAt, { dateStyle: 'long', timeStyle: 'short' })}
                      </Text>
                      <Text color="fg.muted" textAlign="end">{t('answers', { count: row.answeredCount })}</Text>
                    </li>
                  </HStack>
                ))}
              </ul>
            </Box>
          </VStack>
        )
        : (
          <VStack align="stretch" gap={4}>
            {scale
              ? (
                <HStack justify="space-between" align="end" flexWrap="wrap" gap={3}>
                  <HistorySelect
                    label={t('scale')}
                    value={scale.code}
                    onChange={(code) => {
                      setScaleCode(code)
                      setArchive(null)
                      setSaved(false)
                      setStartError(false)
                    }}
                    options={data.scales.map(({ code, label }) => ({
                      value: code,
                      label,
                      disabled: starting && code !== scaleCode,
                    }))}
                  />
                  {scale.series && (
                    <Button colorPalette="brand" minH="44px" loading={starting} disabled={!accepted} onClick={start}>
                      {t('start')}
                    </Button>
                  )}
                </HStack>
              )
              : <Text color="fg.muted">{t('noScales')}</Text>}
            {scale?.series && !data.disclaimerAccepted && (
              <Box>
                <DisclaimerSummary />
                <DisclaimerConsentCheckbox accepted={accepted} onChange={setAccepted} />
              </Box>
            )}
            {startError && <Text role="alert" color="error.fg">{t('startFailed')}</Text>}
            {saved && <Text role="status">{t('saved')}</Text>}
            {archives.length > 0 && (
              <HistorySelect
                label={t('series')}
                value={selectedSeries ?? ''}
                onChange={(series) => setArchive(series === scale?.series ? null : series)}
                options={[
                  ...(scale?.series ? [{ value: scale.series, label: t('currentSeries') }] : []),
                  ...archives.map((row, index) => ({
                    value: row.series,
                    label: t('pastSeries', {
                      index: index + 1,
                      language: row.locale.toUpperCase(),
                      date: format.dateTime(row.createdAt, { dateStyle: 'medium' }),
                    }),
                  })),
                ]}
              />
            )}
            {selected.length > 0
              ? <MeasurementComparison key={selected.map(({ id }) => id).join(',')} rows={selected} />
              : scale?.series && <Text color="fg.muted">{t('noMeasurements')}</Text>}
          </VStack>
        )}
    </VStack>
  )
}
