'use client'

import { Link } from '@/i18n/navigation'
import { Alert, Box, Button, Card, Container, Heading, HStack, Input, Spinner, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { use, useCallback, useEffect, useMemo, useState } from 'react'
import { LuPencil, LuSave } from 'react-icons/lu'
import { getClientDetailAction, updateDisplayNameAction } from '../../_actions/cabinet.action'
import { HexagramChart } from '../../_components/hexagram-chart'
import { PersonalityRadarChart } from '../../_components/personality-radar-chart'
import { PrintButton } from '../../_components/print-button'
import { ProfileDetails } from '../../_components/profile-details'
import { ReportPdfButton } from '../../_components/report-pdf-button'
import { ResultReport } from '../../_components/result-report'
import {
  EXPERIMENTAL_SCALE_CODES,
  formatArchetypeName,
  HEXAGRAM_SCALE_CODES,
  PERSONALITY_TYPES,
  STATE_CODES,
} from '../../_data/personality-types'
import { computeDarkCore } from '../../_lib/dark-core'
import { computeIpsativeRanking } from '../../_lib/ipsative'
import { ClientMessages } from './_components/client-messages'
import { DarkCoreBlock } from './_components/dark-core-block'
import { DarkCoreDynamicsChart } from './_components/dark-core-dynamics-chart'
import { ExperimentalScalesBlock } from './_components/experimental-scales-block'
import { PsychologistNotes } from './_components/psychologist-notes'
import { SessionDynamicsChart } from './_components/session-dynamics-chart'
import { StabilityMapBlock } from './_components/stability-map-block'

type ClientDetail = NonNullable<Awaited<ReturnType<typeof getClientDetailAction>>['data']>

/**
 * Детальная страница клиента в кабинете психолога
 */
export default function ClientDetailPage({ params }: { params: Promise<{ clientId: string }> }) {
  const { clientId } = use(params)
  const locale = useLocale()
  const isRu = locale === 'ru'
  const t = useTranslations('cabinet')

  const [detail, setDetail] = useState<ClientDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  // DisplayName редактирование
  const [editingName, setEditingName] = useState(false)
  const [displayName, setDisplayName] = useState('')

  const loadDetail = useCallback(async () => {
    const result = await getClientDetailAction(clientId)
    if (result.error) {
      setError(result.error)
    } else if (result.data) {
      setDetail(result.data)
      setDisplayName(result.data.link.displayName || '')
    }
    setLoading(false)
  }, [clientId])

  useEffect(() => {
    // Загрузка данных с сервера при монтировании/смене clientId, не производное
    // от пропсов значение
    // oxlint-disable-next-line react/set-state-in-effect
    loadDetail()
  }, [loadDetail])

  const handleSaveDisplayName = async () => {
    if (!detail) {
      return
    }
    await updateDisplayNameAction({
      linkId: detail.link.id,
      displayName: displayName.trim() || undefined,
    })
    setEditingName(false)
    loadDetail()
  }

  // Данные для радарного чарта
  // Локальные переменные ниже — не оптимизация, а способ выровнять фактически
  // читаемые пути с зависимостями useMemo (detail?.foo вместо detail.foo!):
  // React Compiler иначе не может сопоставить ручную мемоизацию с выводимой
  // (react/preserve-manual-memoization) и пропускает оптимизацию компонента.
  const chartData = useMemo(() => {
    const cumulativeScores = detail?.cumulativeScores
    if (!cumulativeScores) {
      return []
    }
    return PERSONALITY_TYPES.map((type) => {
      return {
        type: type.code,
        label: `${formatArchetypeName(type, isRu)}\n(${isRu ? type.clinical : type.clinicalEn})`,
        clinicalLabel: isRu ? type.clinical : type.clinicalEn,
        value: cumulativeScores[type.code] ?? 0,
      }
    })
  }, [detail?.cumulativeScores, isRu])

  // Ipsative-ранжирование профиля: нужно и «ведущим чертам», и контексту тёмного ядра
  const ipsativeRanking = useMemo(() => {
    const cumulativeScores = detail?.cumulativeScores
    const scoreRelevantCounts = detail?.scoreRelevantCounts
    if (!cumulativeScores || !scoreRelevantCounts) {
      return null
    }
    return computeIpsativeRanking(cumulativeScores, scoreRelevantCounts, { exclude: STATE_CODES })
  }, [detail?.cumulativeScores, detail?.scoreRelevantCounts])

  // Индекс «Тёмное ядро». Гейт показа — сам модуль (structure !== 'insufficient'),
  // а не условие «балл > 0» в компоненте: оно не отличает «нет данных» от нуля
  const darkCore = useMemo(() => {
    const cumulativeScores = detail?.cumulativeScores
    const scoreRelevantCounts = detail?.scoreRelevantCounts
    const scoreConfidence = detail?.scoreConfidence
    if (!cumulativeScores || !scoreRelevantCounts || !scoreConfidence) {
      return null
    }
    return computeDarkCore({
      normalized: cumulativeScores,
      relevantCounts: scoreRelevantCounts,
      confidence: scoreConfidence,
      ranking: ipsativeRanking ?? undefined,
    })
  }, [detail?.cumulativeScores, detail?.scoreRelevantCounts, detail?.scoreConfidence, ipsativeRanking])

  if (loading) {
    return (
      <Container maxW="4xl" py={12}>
        <HStack gap={2} color="fg.muted">
          <Spinner size="sm" />
          <Text>Загрузка...</Text>
        </HStack>
      </Container>
    )
  }

  if (error || !detail) {
    return (
      <Container maxW="4xl" py={12}>
        <VStack gap={4}>
          <Alert.Root status="error" variant="outline" borderRadius="md">
            <Alert.Description>{error || 'Клиент не найден'}</Alert.Description>
          </Alert.Root>
          <Button asChild variant="ghost">
            <Link href="/cabinet">{t('backToList')}</Link>
          </Button>
        </VStack>
      </Container>
    )
  }

  return (
    <Container maxW="4xl" py={12}>
      <VStack gap={6} align="start" w="100%">
        {/* Навигация назад и «Сохранить в PDF» (7.6) — обе кнопки на бумагу не попадают */}
        <HStack justify="space-between" w="100%" wrap="wrap" gap={2} data-print-hide="">
          <Button asChild variant="ghost" size="sm">
            <Link href="/cabinet">{t('backToList')}</Link>
          </Button>
          <HStack gap="3" flexWrap="wrap">
            {detail.cumulativeScores && <ReportPdfButton reportId="client-result-report" minH="44px" />}
            <PrintButton size="sm" reportId={detail.cumulativeScores ? 'client-result-report' : undefined} />
          </HStack>
        </HStack>

        {detail.cumulativeScores && (
          <ResultReport
            id="client-result-report"
            source="cumulative"
            subject={detail.client.name ?? undefined}
            scores={detail.cumulativeScores}
            confidence={detail.scoreConfidence}
            relevantCounts={detail.scoreRelevantCounts}
            showClinical
            experimentalScores={detail.cumulativeScores}
            experimentalCounts={detail.scoreRelevantCounts}
          />
        )}

        {/* Имя клиента и displayName */}
        <Card.Root w="100%" variant="outline">
          <Card.Body>
            <HStack justify="space-between" w="100%">
              <VStack align="start" gap={1}>
                <Heading size="lg">{detail.client.name || detail.client.email}</Heading>
                <Text fontSize="sm" color="fg.muted">
                  {detail.client.email}
                </Text>
                <HStack gap={2} mt={1}>
                  <Text fontSize="sm" color="fg.muted">
                    {t('totalAnswered')}: {detail.totalAnswered}
                  </Text>
                  <Text fontSize="sm" color="fg.muted">
                    {t('sessions')}: {detail.sessionsHistory.length}
                  </Text>
                </HStack>
              </VStack>

              {/* DisplayName — рабочая пометка психолога, не для печати */}
              <VStack align="end" gap={1} data-print-hide="">
                {editingName
                  ? (
                    <HStack gap={2}>
                      <Input
                        size="sm"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={t('displayName')}
                        w="200px"
                      />
                      <Button size="sm" onClick={handleSaveDisplayName}>
                        <LuSave size={14} />
                      </Button>
                    </HStack>
                  )
                  : (
                    <HStack gap={1}>
                      <Text fontSize="sm" color="fg.muted">
                        {detail.link.displayName || t('displayName')}
                      </Text>
                      <Button size="xs" variant="ghost" onClick={() => setEditingName(true)}>
                        <LuPencil size={12} />
                      </Button>
                    </HStack>
                  )}
                <Text fontSize="xs" color="fg.muted">
                  {t('displayNameHint')}
                </Text>
              </VStack>
            </HStack>
          </Card.Body>
        </Card.Root>

        {/* Радарный чарт */}
        {chartData.length > 0 && (
          <PersonalityRadarChart
            data={chartData}
            title={t('cumulativeProfile')}
            color="green.500"
          />
        )}

        {/* Архитектура личности: гексаграмма триад (этап 5.2) — если клиент проходил банк v2 */}
        {detail.cumulativeScores && HEXAGRAM_SCALE_CODES.some((code) => (detail.cumulativeScores![code] ?? 0) > 0) && (
          <Card.Root w="100%" variant="outline">
            <Card.Body>
              <HexagramChart
                scores={detail.cumulativeScores}
                title={t('personalityArchitecture')}
              />
            </Card.Body>
          </Card.Root>
        )}

        {
          /* Экспериментальные шкалы (этап 5.5) — только если клиент отвечал на их вопросы.
            Измеренность считаем по числу ответов: балл 0 бывает и при отсутствии данных */
        }
        {detail.cumulativeScores
          && EXPERIMENTAL_SCALE_CODES.some((code) => (detail.scoreRelevantCounts?.[code] ?? 0) > 0) && (
          <ExperimentalScalesBlock
            scores={detail.cumulativeScores}
            relevantCounts={detail.scoreRelevantCounts ?? undefined}
          />
        )}

        {/* Тёмное ядро (Фаза 3) — гейт вычислен модулем, не условием «балл > 0» */}
        {darkCore && darkCore.structure !== 'insufficient' && <DarkCoreBlock index={darkCore} />}

        {/* Динамика ядра по сессиям — пересчёт по ответам каждой порции (волна 7.1) */}
        <DarkCoreDynamicsChart sessions={detail.sessionsHistory} />

        {/* Динамика по сессиям */}
        <SessionDynamicsChart sessions={detail.sessionsHistory} />

        {/* Карта стабильности и «в грусти / в ресурсе» — с трёх сессий (волна 7.2) */}
        <StabilityMapBlock sessions={detail.sessionsHistory} />

        {/* Текстовые детали профиля — с relevantCounts включается ipsative-ранжирование */}
        {detail.cumulativeScores && (
          <ProfileDetails
            scores={detail.cumulativeScores}
            confidence={detail.scoreConfidence ?? undefined}
            relevantCounts={detail.scoreRelevantCounts ?? undefined}
          />
        )}

        {/* Сообщения клиенту (волна 7.5) — в отличие от заметок, клиент их видит */}
        <Box w="100%" data-print-hide="">
          <ClientMessages linkId={detail.link.id} messages={detail.messages} onSent={loadDetail} />
        </Box>

        {/* Заметки психолога */}
        {/* Заметки приватны — распечатка карточки может уйти клиенту */}
        <Box w="100%" data-print-hide="">
          <PsychologistNotes linkId={detail.link.id} notes={detail.notes} onUpdate={loadDetail} />
        </Box>
      </VStack>
    </Container>
  )
}
