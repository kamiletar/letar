'use client'

import { Link } from '@/i18n/navigation'
import { Box, Button, Container, Grid, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { type ReactNode, useSyncExternalStore } from 'react'
import { LuArrowDown, LuArrowRight } from 'react-icons/lu'
import { chooseHomeAction, EMPTY_HOME_LOCAL_STATE, type HomeLocalState } from '../_lib/home-action'
import type { HomeProgress } from '../_lib/home-progress'
import { hasInvalidQuizDraft, readQuizDraft } from '../_lib/quiz-draft'
import { readPendingQuiz } from '../_lib/quiz-pending'
import { BankProgressSummary } from './bank-progress-summary'
import { HomeSituations } from './home-situations'

type LocalSignal = 'none' | 'preview' | 'retry' | 'valid' | 'invalid'

function getBrowserSignal(data: HomeProgress): LocalSignal {
  const { userId, unavailable } = data
  if (unavailable && !userId) { return 'none' }

  const pending = readPendingQuiz(userId)
  if (pending) {
    if (userId) { return 'retry' }
    if (pending.mode === 'full' && pending.previewScores) { return 'preview' }
  }
  if (readQuizDraft('full', userId)) { return 'valid' }
  if (hasInvalidQuizDraft('full', userId)) { return 'invalid' }
  if (userId && readQuizDraft('full', null)) { return 'valid' }
  return 'none'
}

function subscribe(callback: () => void) {
  window.addEventListener('pageshow', callback)
  window.addEventListener('storage', callback)
  return () => {
    window.removeEventListener('pageshow', callback)
    window.removeEventListener('storage', callback)
  }
}

function getServerSignal(): LocalSignal {
  return 'none'
}

export function HomeEntry({ data, intro, conditions, firstVisit, children }: {
  data: HomeProgress
  intro?: ReactNode
  conditions?: ReactNode
  firstVisit?: ReactNode
  children: ReactNode
}) {
  const t = useTranslations('home')
  const quiz = useTranslations('quiz.intro')
  const journey = useTranslations('journey')
  const signal = useSyncExternalStore(subscribe, () => getBrowserSignal(data), getServerSignal)
  const local: HomeLocalState = signal === 'preview' || signal === 'retry'
    ? { ...EMPTY_HOME_LOCAL_STATE, pending: signal }
    : { ...EMPTY_HOME_LOCAL_STATE, draft: signal }
  const action = chooseHomeAction(data, local)

  return (
    <>
      <Container maxW="6xl" py={{ base: '8', md: '12', lg: '16' }}>
        <Grid
          gap={{ base: '6', lg: '10' }}
          alignItems="center"
          templateColumns={{ base: 'minmax(0, 1fr)', md: 'minmax(0, 1.16fr) minmax(0, 1fr)' }}
        >
          <VStack minW="0" align="stretch" gap={{ base: '4', lg: '6' }}>
            {intro}
            {!action.collapseExample && firstVisit}
            {data.progress && !data.unavailable && <BankProgressSummary progress={data.progress} />}
            {data.unavailable && <Text role="status" color="fg.muted">{t('progressUnavailable')}</Text>}
            <HStack gap={{ base: '1', md: '3' }} flexWrap="wrap">
              <Button
                asChild
                colorPalette="brand"
                size="xl"
                borderRadius="full"
                minH="52px"
                h="auto"
                px={{ base: '3', md: '6' }}
                py="3"
                whiteSpace="normal"
              >
                <Link href={action.href} prefetch={false}>
                  {action.key === 'updated' ? quiz('answerUpdated') : t(`action.${action.key}`)}
                  <LuArrowRight aria-hidden />
                </Link>
              </Button>
              {action.showProfile && (
                <Button asChild variant="plain" minH="44px" h="auto" py="2" whiteSpace="normal">
                  <Link href="/profile" prefetch={false}>{t('action.profile')}</Link>
                </Button>
              )}
              {!action.collapseExample && (
                <Button asChild variant="ghost" minH="44px" h="auto" px="2" py="2" whiteSpace="normal">
                  <a href="#situations">
                    {t('jump')} <LuArrowDown aria-hidden />
                  </a>
                </Button>
              )}
            </HStack>
            <Box>
              {!data.userId && !action.collapseExample && (
                <Text color="fg.muted" fontSize="sm" maxW="54ch">{t('guest')}</Text>
              )}
              {conditions}
            </Box>
          </VStack>
          {action.collapseExample
            ? (
              <VStack minW="0" align="stretch" gap="3">
                {[
                  { href: '/together', title: t('together'), hint: t('togetherHint') },
                  { href: '/perspectives', title: journey('peer'), hint: t('perspectiveHint') },
                ].map(({ href, title, hint }) => (
                  <Box
                    asChild
                    key={href}
                    minH="44px"
                    p="4"
                    borderWidth="1px"
                    borderRadius="xl"
                    bg="bg.subtle"
                    _hover={{ borderColor: 'brand.fg' }}
                    _focusVisible={{ outline: '2px solid', outlineColor: 'brand.focusRing', outlineOffset: '2px' }}
                  >
                    <Link href={href} prefetch={false}>
                      <HStack justify="space-between" color="brand.fg" mb="1">
                        <Text asChild fontWeight="semibold">
                          <span>{title}</span>
                        </Text>
                        <LuArrowRight aria-hidden style={{ flexShrink: 0 }} />
                      </HStack>
                      <Text asChild fontSize="sm" color="fg.muted">
                        <span>{hint}</span>
                      </Text>
                    </Link>
                  </Box>
                ))}
              </VStack>
            )
            : (
              <Box maxW={{ base: '18rem', md: 'full' }} mx="auto" aria-hidden="true">
                <Image
                  src="/reflection.webp"
                  alt=""
                  width={1080}
                  height={1080}
                  loading="eager"
                  fetchPriority="high"
                  sizes="(min-width: 1200px) 500px, (min-width: 768px) 44vw, 288px"
                />
              </Box>
            )}
        </Grid>
      </Container>
      {action.collapseExample
        ? (
          <Container maxW="6xl" pb="10">
            <Box asChild borderWidth="1px" borderRadius="xl" bg="bg.subtle">
              <details>
                <Box asChild px="4" py="3" minH="44px" cursor="pointer" fontWeight="semibold">
                  <summary>{quiz('exampleSummary')}</summary>
                </Box>
                {children}
              </details>
            </Box>
          </Container>
        )
        : (
          <>
            <HomeSituations />
            {children}
          </>
        )}
    </>
  )
}
