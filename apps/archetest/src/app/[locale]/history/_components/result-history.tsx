'use client'

import { Box, Button, Heading, HStack, Icon, SimpleGrid, Tabs, Text, VStack } from '@chakra-ui/react'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  LuArrowLeft,
  LuArrowRight,
  LuCalendarDays,
  LuChartNoAxesCombined,
  LuChevronDown,
  LuList,
  LuPause,
  LuPlay,
} from 'react-icons/lu'
import type { getResultHistoryAction } from '../../_actions/result-history.action'
import { PersonalityRadarChart } from '../../_components/personality-radar-chart'
import { findRecentProfileChange, getHistoryScalePoint } from '../../_lib/profile-history'
import { formatProfilePercent } from '../../_lib/profile-sections'

type History = NonNullable<Awaited<ReturnType<typeof getResultHistoryAction>>>
type ProfilePoint = NonNullable<ReturnType<typeof getHistoryScalePoint>>
const PLAY_INTERVAL_MS = 2000

function HistorySelect({ label, value, onChange, options }: {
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

function pointTime(row: ProfilePoint) {
  return new Date(row.completedAt).getTime()
}

function ProfileComparison({ rows }: { rows: ProfilePoint[] }) {
  const t = useTranslations('history')
  const format = useFormatter()
  const [baseId, setBaseId] = useState(rows.at(-2)?.id)
  const [endId, setEndId] = useState(rows.at(-1)?.id)
  const base = rows.findIndex((row) => row.id === baseId)
  const end = rows.findIndex((row) => row.id === endId)
  const earlier = rows[base]!
  const later = rows[end]!
  const latest = rows.at(-1)!
  const startTime = pointTime(rows[0]!)
  const duration = pointTime(latest) - startTime
  const percent = (score: number) => format.number(score / 100, { style: 'percent', maximumFractionDigits: 1 })
  const date = (value: Date) => format.dateTime(value, { dateStyle: 'medium' })
  const pointX = (row: ProfilePoint) => duration ? 6 + 88 * (pointTime(row) - startTime) / duration : 50
  const pointY = (row: ProfilePoint) => 100 - row.score
  const label = (row: ProfilePoint) =>
    format.dateTime(row.completedAt, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }) + ' · ' + percent(row.score) + ' · ' + t('answers', { count: row.relevantCount })

  function chooseBase(index: number) {
    setBaseId(rows[index]?.id)
    setEndId(rows[Math.max(index + 1, end)]?.id)
  }

  function chooseEnd(index: number) {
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
            <VStack gap={1} align={{ base: 'start', sm: 'end' }} aria-live="polite">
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
            <Box role="group" aria-label={t('chart')} pt={2}>
              <HStack align="stretch" gap={2}>
                <VStack justify="space-between" align="end" color="fg.muted" fontSize="xs" my="-2">
                  {[100, 75, 50, 25, 0].map((score) => <Text key={score}>{percent(score)}</Text>)}
                </VStack>
                <Box position="relative" h={{ base: '154px', md: '216px' }} flex="1" color="brand.fg">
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
                <Text>{date(rows[0]!.completedAt)}</Text>
                <Text>{date(latest.completedAt)}</Text>
              </HStack>
            </Box>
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
        </VStack>
      )}
    </VStack>
  )
}

export function ResultHistory({ data }: { data: History }) {
  const t = useTranslations('history')
  const format = useFormatter()
  const locale = useLocale()
  const [selectedIndex, setSelectedIndex] = useState(data.snapshots.length - 1)
  const [playing, setPlaying] = useState(false)
  const [scaleCode, setScaleCode] = useState<string | null>(null)
  const activeScale = data.scales.find(({ code }) => code === scaleCode)
  const timeline = useRef<HTMLDivElement>(null)
  const activePoint = useRef<HTMLButtonElement>(null)
  const detailHeading = useRef<HTMLHeadingElement>(null)
  const scalePicker = useRef<HTMLDivElement>(null)
  const selected = data.snapshots[selectedIndex]
  const profile = selected?.profile
  const radarData = useMemo(
    () =>
      profile
        ? data.scales.map(({ code, label }) => ({ type: code, label, value: profile.normalized[code] }))
        : [],
    [data.scales, profile],
  )
  const points = activeScale
    ? data.snapshots.flatMap((snapshot) => {
      const point = getHistoryScalePoint(snapshot, activeScale.code)
      return point ? [point] : []
    })
    : []
  const recent = useMemo(() =>
    findRecentProfileChange(
      data.snapshots,
      data.scales.map(({ code }) => code),
      (date) => format.dateTime(date, { dateStyle: 'medium' }),
    ), [data.scales, data.snapshots, format])
  const recentLabel = data.scales.find(({ code }) => code === recent?.code)?.label

  useEffect(() => {
    if (!playing) {
      return
    }
    const timeout = window.setTimeout(() => {
      const next = selectedIndex + 1
      setSelectedIndex(next)
      if (next >= data.snapshots.length - 1) {
        setPlaying(false)
      }
    }, PLAY_INTERVAL_MS)
    return () => window.clearTimeout(timeout)
  }, [playing, selectedIndex, data.snapshots.length])

  useEffect(() => {
    const track = timeline.current
    const point = activePoint.current
    if (track && point) {
      const trackBounds = track.getBoundingClientRect()
      const pointBounds = point.getBoundingClientRect()
      const delta = pointBounds.left - trackBounds.left - (track.clientWidth - pointBounds.width) / 2
      track.scrollLeft += delta
    }
  }, [selectedIndex, scaleCode])

  function togglePlayback() {
    if (!playing && selectedIndex === data.snapshots.length - 1) {
      setSelectedIndex(0)
    }
    setPlaying(!playing)
  }

  function openScale(code: string) {
    setPlaying(false)
    setScaleCode(code)
    window.requestAnimationFrame(() => detailHeading.current?.focus({ preventScroll: true }))
  }

  function closeScale() {
    setScaleCode(null)
    window.requestAnimationFrame(() => scalePicker.current?.querySelector('select')?.focus({ preventScroll: true }))
  }

  return (
    <Tabs.Root
      defaultValue="changes"
      variant="enclosed"
      colorPalette="brand"
      fitted
      lazyMount
      onValueChange={({ value }) => {
        if (value !== 'changes') {
          setPlaying(false)
        }
      }}
    >
      <Tabs.List w={{ base: 'full', sm: 'auto' }} aria-label={t('title')}>
        <Tabs.Trigger value="changes" minH="44px">
          <LuChartNoAxesCombined aria-hidden /> {t('changes')}
        </Tabs.Trigger>
        <Tabs.Trigger value="portions" minH="44px">
          <LuList aria-hidden /> {t('portions')}
        </Tabs.Trigger>
      </Tabs.List>

      <Tabs.Content value="changes" pt={4}>
        <VStack align="stretch" gap={5} borderWidth="1px" borderRadius="2xl" p={{ base: 4, md: 7 }}>
          <Box
            as="section"
            id="recent-profile-change"
            aria-labelledby="recent-profile-title"
            scrollMarginTop="6rem"
            p={{ base: 3, md: 4 }}
            bg="bg.subtle"
            borderRadius="lg"
          >
            <Heading as="h2" id="recent-profile-title" size="md">{t('whatChanged')}</Heading>
            {recent
              ? (
                <VStack mt="2" align="stretch" gap="1">
                  <Text fontWeight="semibold">{recentLabel}</Text>
                  {[recent.earlier, recent.later].map((point) => (
                    <Text key={point.id} fontSize="sm">
                      {t('recentPoint', {
                        date: format.dateTime(point.completedAt, { dateStyle: 'medium' }),
                        score: formatProfilePercent(point.score, locale),
                        answers: t('answers', { count: point.relevantCount }),
                      })}
                    </Text>
                  ))}
                  <Text fontWeight="semibold">
                    {t('points', {
                      value: format.number(recent.difference, {
                        maximumFractionDigits: 1,
                        signDisplay: 'exceptZero',
                      }),
                    })}
                  </Text>
                  <Text color="fg.muted" fontSize="sm">{t('recentChangeHint')}</Text>
                </VStack>
              )
              : <Text mt="2" color="fg.muted" fontSize="sm">{t('noRecentChange')}</Text>}
          </Box>
          {activeScale
            ? (
              <>
                <Button variant="plain" alignSelf="start" px={0} minH="44px" onClick={closeScale}>
                  <LuArrowLeft aria-hidden /> {t('backToRadar')}
                </Button>
                <Heading asChild size="xl">
                  <h2 ref={detailHeading} tabIndex={-1}>{activeScale.label}</h2>
                </Heading>
                {points.length > 0
                  ? <ProfileComparison key={activeScale.code} rows={points} />
                  : <Text color="fg.muted">{t('notEnoughAnswers')}</Text>}
              </>
            )
            : (
              <>
                <Box>
                  <Heading asChild size="lg" mb={1}>
                    <h2>{t('profileTrend')}</h2>
                  </Heading>
                  <Text color="fg.muted" maxW="65ch">{t('profileTrendHint')}</Text>
                </Box>
                {selected
                  ? (
                    <>
                      <Box bg="bg.subtle" borderRadius="xl" px={{ base: 3, md: 5 }} pt={3} pb={2}>
                        <HStack justify="space-between" align="center" gap={3} mb={1}>
                          <Text fontWeight="semibold">{t('timeline')}</Text>
                          {data.snapshots.length > 1 && (
                            <Button
                              size="sm"
                              variant="surface"
                              colorPalette="brand"
                              minH="44px"
                              onClick={togglePlayback}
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
                          {data.snapshots.map(({ id, completedAt }, index) => {
                            const active = id === selected.id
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
                                onClick={() => {
                                  setPlaying(false)
                                  setSelectedIndex(index)
                                }}
                              >
                                {index < data.snapshots.length - 1 && (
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
                      <VStack align="stretch" gap={4} bg="bg.panel" borderRadius="xl" py={4}>
                        <VStack gap={1} textAlign="center" aria-live={playing ? 'off' : 'polite'}>
                          <Text fontSize="sm" color="brand.fg" fontWeight="semibold">
                            {t('selectedPoint', { index: selectedIndex + 1, total: data.snapshots.length })}
                          </Text>
                          <Heading asChild size="lg">
                            <h3>{format.dateTime(selected.completedAt, { dateStyle: 'long' })}</h3>
                          </Heading>
                          {profile && <Text color="fg.muted" fontSize="sm">{t('radarHint')}</Text>}
                        </VStack>
                        {profile
                          ? (
                            <>
                              <PersonalityRadarChart
                                data={radarData}
                                title={t('radarTitle')}
                                color="brand.fg"
                                confidence={profile.confidence}
                                onScaleSelect={openScale}
                              />
                              <Box ref={scalePicker} maxW="sm" w="full" mx="auto">
                                <HistorySelect
                                  label={t('openScale')}
                                  value=""
                                  onChange={openScale}
                                  options={[
                                    { value: '', label: t('selectScale') },
                                    ...data.scales.map(({ code, label }) => ({
                                      value: code,
                                      label,
                                    })),
                                  ]}
                                />
                              </Box>
                            </>
                          )
                          : <Text color="fg.muted" textAlign="center">{t('noSavedAnswers')}</Text>}
                      </VStack>
                    </>
                  )
                  : <Text color="fg.muted">{t('noCompletedQuiz')}</Text>}
              </>
            )}
        </VStack>
      </Tabs.Content>

      <Tabs.Content value="portions" pt={4}>
        <VStack align="stretch" gap={4} borderWidth="1px" borderRadius="2xl" p={{ base: 4, md: 7 }}>
          <Box>
            <Heading asChild size="lg" mb={1}>
              <h2>{t('completedPortions')}</h2>
            </Heading>
            <Text color="fg.muted">{t(data.portions.length ? 'portionHint' : 'noPortions')}</Text>
          </Box>
          {data.portions.length > 0 && (
            <VStack asChild align="stretch" gap={0} listStyleType="none">
              <ul>
                {data.portions.map((row) => (
                  <HStack
                    asChild
                    key={row.id}
                    justify="space-between"
                    py={3}
                    gap={3}
                    borderTopWidth="1px"
                    borderColor="border"
                  >
                    <li>
                      <HStack gap={3}>
                        <Icon boxSize={4} color="fg.muted">
                          <LuCalendarDays aria-hidden />
                        </Icon>
                        {row.completedAt && (
                          <Text asChild>
                            <time dateTime={row.completedAt.toISOString()}>
                              {format.dateTime(row.completedAt, { dateStyle: 'medium', timeStyle: 'short' })}
                            </time>
                          </Text>
                        )}
                      </HStack>
                      <Text color="fg.muted" textAlign="end" flexShrink={0} fontSize="sm">
                        {t('answers', { count: row.answeredCount })}
                      </Text>
                    </li>
                  </HStack>
                ))}
              </ul>
            </VStack>
          )}
        </VStack>
      </Tabs.Content>
    </Tabs.Root>
  )
}
