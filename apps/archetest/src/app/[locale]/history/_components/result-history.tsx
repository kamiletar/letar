'use client'

import { Box, Button, Heading, HStack, Icon, Tabs, Text, VStack } from '@chakra-ui/react'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef, useState } from 'react'
import { LuArrowLeft, LuCalendarDays, LuChartNoAxesCombined, LuList } from 'react-icons/lu'
import type { getResultHistoryAction } from '../../_actions/result-history.action'
import { PersonalityRadarChart } from '../../_components/personality-radar-chart'
import { findRecentProfileChange } from '../../_lib/profile-history'
import { formatProfilePercent, getProfileScale } from '../../_lib/profile-sections'

import { HistoryTimeline } from './history-timeline'
import { HistorySelect, ProfileComparison } from './profile-comparison'

type History = NonNullable<Awaited<ReturnType<typeof getResultHistoryAction>>>
const PLAY_INTERVAL_MS = 2000

export function ResultHistory({ data }: { data: History }) {
  // Порции принадлежат одному владельцу. Смена набора сбрасывает дату, фокус и таймер.
  return <HistoryView key={data.snapshots.at(-1)?.id} data={data} />
}

function HistoryView({ data }: { data: History }) {
  const t = useTranslations('history')
  const format = useFormatter()
  const locale = useLocale()
  const [selectedIndex, setSelectedIndex] = useState(data.snapshots.length - 1)
  const [playing, setPlaying] = useState(false)
  const [scaleCode, setScaleCode] = useState<string | null>(null)
  const activeScale = data.scales.find(({ code }) => code === scaleCode)
  const recentButton = useRef<HTMLButtonElement>(null)
  const detailHeading = useRef<HTMLHeadingElement>(null)
  const scalePicker = useRef<HTMLDivElement>(null)
  const radar = useRef<HTMLDivElement>(null)
  const scaleTrigger = useRef<string | null>(null)
  const selected = data.snapshots[selectedIndex]
  const profile = selected?.profile
  const radarData = useMemo(
    () =>
      profile
        ? data.scales.flatMap(({ code, label }) => {
          const { score, answered } = getProfileScale(code, profile.normalized, profile.relevantCounts)
          return score === null ? [] : [{ type: code, label, value: score, answered }]
        })
        : [],
    [data.scales, profile],
  )
  const recent = useMemo(() =>
    findRecentProfileChange(
      data.snapshots.slice(0, selectedIndex + 1),
      data.scales.map(({ code }) => code),
      (date) => format.dateTime(date, { dateStyle: 'medium' }),
    ), [data.scales, data.snapshots, format, selectedIndex])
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

  function togglePlayback() {
    if (data.snapshots.length < 2) { return }
    if (!playing && selectedIndex === data.snapshots.length - 1) {
      setSelectedIndex(0)
    }
    setPlaying(!playing)
  }

  useEffect(() => {
    if (scaleCode !== null || !scaleTrigger.current) { return }
    const trigger = scaleTrigger.current
    scaleTrigger.current = null
    const focusPicker = () => scalePicker.current?.querySelector('select')?.focus()
    if (trigger === 'recent') {
      recentButton.current?.focus()
      return
    }
    if (trigger === 'picker') {
      const frame = requestAnimationFrame(focusPicker)
      return () => cancelAnimationFrame(frame)
    }

    const chart = radar.current
    if (!chart) { return }
    const focusAxis = () => {
      const axis = Array.from(chart.querySelectorAll<SVGElement | HTMLElement>(
        'button[data-radar-scale], [role="button"][data-radar-scale]',
      ))
        .find((node) => node.dataset.radarScale === trigger)
      if (!axis) { return false }
      axis.focus()
      return document.activeElement === axis
    }
    if (focusAxis()) { return }
    const observer = new MutationObserver(() => {
      if (focusAxis()) {
        observer.disconnect()
        window.clearTimeout(fallback)
      }
    })
    observer.observe(chart, { childList: true, subtree: true })
    const fallback = window.setTimeout(() => {
      observer.disconnect()
      focusPicker()
    }, 1000)
    return () => {
      observer.disconnect()
      window.clearTimeout(fallback)
    }
  }, [scaleCode])

  function openScale(code: string, trigger: string) {
    if (!data.scales.some((scale) => scale.code === code)) { return }
    scaleTrigger.current = trigger
    setPlaying(false)
    setScaleCode(code)
    window.requestAnimationFrame(() => detailHeading.current?.focus())
  }

  function closeScale() {
    setScaleCode(null)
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
          {!activeScale && (
            <Box
              asChild
              scrollMarginTop="6rem"
              p={{ base: 3, md: 4 }}
              bg="bg.subtle"
              borderRadius="lg"
            >
              <section id="recent-profile-change" aria-labelledby="recent-profile-title">
                <Heading asChild size="md">
                  <h2 id="recent-profile-title">{t('whatChanged')}</h2>
                </Heading>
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
                      <Button
                        ref={recentButton}
                        variant="outline"
                        colorPalette="brand"
                        alignSelf="start"
                        minH="44px"
                        h="auto"
                        whiteSpace="normal"
                        py="2"
                        maxW="full"
                        onClick={() => openScale(recent.code, 'recent')}
                      >
                        {t('exploreChange')}
                      </Button>
                    </VStack>
                  )
                  : <Text mt="2" color="fg.muted" fontSize="sm">{t('noRecentChange')}</Text>}
              </section>
            </Box>
          )}
          {activeScale
            ? (
              <>
                <Button variant="plain" alignSelf="start" px={0} minH="44px" onClick={closeScale}>
                  <LuArrowLeft aria-hidden /> {t('backToRadar')}
                </Button>
                <Heading asChild size="xl">
                  <h2 ref={detailHeading} tabIndex={-1}>{activeScale.label}</h2>
                </Heading>
                <ProfileComparison
                  code={activeScale.code}
                  key={activeScale.code}
                  snapshots={data.snapshots}
                  selectedIndex={selectedIndex}
                />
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
                      <HistoryTimeline
                        snapshots={data.snapshots}
                        selectedIndex={selectedIndex}
                        playing={playing}
                        onTogglePlayback={togglePlayback}
                        onSelect={(index) => {
                          setPlaying(false)
                          setSelectedIndex(index)
                        }}
                      />
                      <VStack align="stretch" gap={4} bg="bg.panel" borderRadius="xl" py={4}>
                        <VStack gap={1} textAlign="center" aria-live={playing ? 'off' : 'polite'}>
                          <Text fontSize="sm" color="brand.fg" fontWeight="semibold">
                            {t('selectedPoint', { index: selectedIndex + 1, total: data.snapshots.length })}
                          </Text>
                          <Heading asChild size="lg">
                            <h3>{format.dateTime(selected.completedAt, { dateStyle: 'long' })}</h3>
                          </Heading>
                          {radarData.length > 0 && <Text color="fg.muted" fontSize="sm">{t('radarHint')}</Text>}
                        </VStack>
                        {radarData.length > 0
                          ? (
                            <Box ref={radar}>
                              <PersonalityRadarChart
                                data={radarData}
                                title={t('radarTitle')}
                                color="brand.fg"
                                confidence={profile?.confidence}
                                onScaleSelect={(code) => openScale(code, code)}
                              />
                            </Box>
                          )
                          : <Text color="fg.muted" textAlign="center">{t('noSavedAnswers')}</Text>}
                        {profile && (
                          <Box ref={scalePicker} maxW="sm" w="full" mx="auto">
                            <HistorySelect
                              label={t('openScale')}
                              value=""
                              onChange={(code) => openScale(code, 'picker')}
                              options={[
                                { value: '', label: t('selectScale') },
                                ...data.scales.map(({ code, label }) => ({ value: code, label })),
                              ]}
                            />
                          </Box>
                        )}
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
