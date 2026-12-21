'use client'

import { Box, Grid, Link, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { type ReactNode, useEffect, useState } from 'react'

const SECTION_IDS = {
  radar: 'quiz-result-radar',
  hexagram: 'report-hexagram',
  traits: 'report-traits',
  practices: 'report-practices',
  scales: 'report-scales',
  triads: 'report-triads',
  report: 'report-export',
} as const

export function ReportReadingLayout({
  children,
  summaryId,
  hasDetails = true,
  hasPractices = false,
}: {
  children: ReactNode
  summaryId: string
  hasDetails?: boolean
  hasPractices?: boolean
}) {
  const t = useTranslations('quiz.resultNavigation')
  const [current, setCurrent] = useState(summaryId)

  useEffect(() => {
    const sections = [summaryId, ...Object.values(SECTION_IDS)]
    let focusFrame = 0
    let scrollFrame = 0
    const readHash = () => {
      const hash = window.location.hash.slice(1)
      const id = hash === SECTION_IDS.hexagram && !hasDetails ? SECTION_IDS.radar : hash
      const heading = sections.includes(id) ? document.getElementById(id) : null
      if (!heading) { return }
      const disclosure = heading.closest('details')
      if (disclosure) { disclosure.open = true }
      setCurrent(id)
      cancelAnimationFrame(focusFrame)
      focusFrame = requestAnimationFrame(() => {
        heading.focus({ preventScroll: true })
        heading.scrollIntoView?.({ block: 'start' })
      })
    }
    const updateOnScroll = () => {
      cancelAnimationFrame(scrollFrame)
      scrollFrame = requestAnimationFrame(() => {
        const focused = document.activeElement
        if (focused && sections.includes(focused.id)) {
          const { top, bottom } = focused.getBoundingClientRect()
          if (top >= 0 && bottom <= window.innerHeight) {
            setCurrent(focused.id)
            return
          }
        }
        const seen = sections.flatMap((id) => {
          const element = document.getElementById(id)
          if (!element?.getClientRects().length) { return [] }
          const top = element.getBoundingClientRect().top
          return top <= 120 ? [{ id, top }] : []
        })
        seen.sort((a, b) => b.top - a.top)
        setCurrent(seen[0]?.id ?? summaryId)
      })
    }
    readHash()
    window.addEventListener('hashchange', readHash)
    window.addEventListener('scroll', updateOnScroll, { passive: true })
    return () => {
      cancelAnimationFrame(focusFrame)
      cancelAnimationFrame(scrollFrame)
      window.removeEventListener('hashchange', readHash)
      window.removeEventListener('scroll', updateOnScroll)
    }
  }, [summaryId, hasDetails])

  const targets = [
    { key: 'summary' as const, id: summaryId },
    ...Object.entries(SECTION_IDS)
      .filter(([key]) => key === 'radar' || (hasDetails && (key !== 'practices' || hasPractices))).map(([key, id]) => ({
        key: key as keyof typeof SECTION_IDS,
        id,
      })),
  ]

  return (
    <Grid w="full" gap="5" alignItems="start" templateColumns={{ base: 'minmax(0, 1fr)', xl: '12rem minmax(0, 1fr)' }}>
      <Box position={{ xl: 'sticky' }} top={{ xl: '6rem' }} data-print-hide="">
        <Box
          asChild
          display="flex"
          flexDirection={{ base: 'row', xl: 'column' }}
          flexWrap="wrap"
          alignItems="start"
          columnGap="3"
        >
          <nav aria-label={t('title')} className="result-index">
            {targets.map(({ key, id }) => (
              <Link
                key={id}
                asChild
                display="inline-flex"
                alignItems="center"
                minH="44px"
                px="2"
                borderRadius="md"
                _current={{ bg: 'brand.subtle', fontWeight: 'semibold' }}
              >
                <a href={`#${id}`} aria-current={current === id ? 'location' : undefined}>{t(key)}</a>
              </Link>
            ))}
          </nav>
        </Box>
      </Box>
      <VStack minW={0} gap={{ base: '5', md: '8' }}>
        {children}
        <Link asChild display="inline-flex" minH="44px" alignItems="center" data-print-hide="">
          <a href={`#${summaryId}`}>{t('backToSummary')}</a>
        </Link>
      </VStack>
    </Grid>
  )
}
