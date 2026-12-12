'use client'

import { Box, Button, Heading, HStack, SimpleGrid, Switch, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState } from 'react'
import { LuCheck } from 'react-icons/lu'
import { getQuestionCopy } from '../_lib/question-copy'

interface QuizQuestionCardProps {
  /** Текст вопроса */
  scenario: string
  /** Варианты ответа (уже перемешанные) */
  options: { text: string; originalIndex: number }[]
  /** Уже выбранный ответ (originalIndex) или undefined */
  selectedOption?: number
  /** Явный пропуск, сохранённый в черновике. */
  isSkipped?: boolean
  /** ID строки прогресса с номером вопроса. */
  positionId?: string
  autoAdvance?: boolean
  onAutoAdvanceChange?: (enabled: boolean) => void
  onPause?: () => void
  isLastQuestion?: boolean
  /** Колбэк при выборе ответа */
  onAnswer: (originalIndex: number) => void
  /** Переход к следующему вопросу */
  onNext: () => void
  /** Переход к предыдущему вопросу, если он есть */
  onPrevious?: () => void
  /** Пропуск вопроса (убрать ответ если был) */
  onSkip: () => void
}

export function QuizQuestionCard({
  scenario,
  options,
  selectedOption,
  isSkipped = false,
  positionId,
  autoAdvance = true,
  onAutoAdvanceChange,
  onPause,
  isLastQuestion = false,
  onAnswer,
  onNext,
  onPrevious,
  onSkip,
}: QuizQuestionCardProps) {
  const t = useTranslations('quiz')
  const resolved = selectedOption !== undefined || isSkipped
  const nextLabel = isLastQuestion ? 'finish' : resolved ? 'next' : 'deferQuestion'
  const { question, note } = getQuestionCopy(scenario)
  const [justAnswered, setJustAnswered] = useState(false)
  // Оптимистичное выделение (5.4): подсветка выбранного варианта рендерится
  // мгновенно на клиенте, не дожидаясь round-trip через состояние родителя.
  // Сброс при смене вопроса — не через эффект, а через remount: родитель обязан
  // передавать `key`, зависящий от вопроса (id/questionNumber), тогда React сам
  // обнуляет весь локальный стейт компонента (см. React docs: "Resetting all
  // state when a prop changes").
  const [optimisticIndex, setOptimisticIndex] = useState<number | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  // Карточка монтируется заново по ID вопроса, поэтому выбор ответа не меняет фокус.
  useEffect(() => {
    if (document.activeElement?.closest('[aria-modal="true"]')) { return }
    const position = positionId ? document.getElementById(positionId) : null
    if (position) {
      const top = position.getBoundingClientRect().top
      const bannerHeight = window.getComputedStyle(document.documentElement).getPropertyValue(
        '--letar-cookie-banner-height',
      )
      const visibleBottom = window.innerHeight - (Number.parseFloat(bannerHeight) || 0)
      if (top < 0 || top >= visibleBottom) {
        position.scrollIntoView({ block: 'start', behavior: 'instant' })
      }
    }
    headingRef.current?.focus({ preventScroll: true })
  }, [positionId])

  // Авто-переход через 400ms после ответа
  useEffect(() => {
    if (!justAnswered || !autoAdvance) {
      return
    }
    const timer = setTimeout(() => {
      setJustAnswered(false)
      onNext()
    }, 400)
    return () => clearTimeout(timer)
  }, [autoAdvance, justAnswered, onNext])

  const handleSelect = useCallback(
    (originalIndex: number) => {
      // Сначала — мгновенная локальная подсветка (0ms lag), затем ответ родителю
      setOptimisticIndex(originalIndex)
      onAnswer(originalIndex)
      setJustAnswered(autoAdvance)
    },
    [autoAdvance, onAnswer],
  )

  return (
    <VStack gap={6} w="100%">
      <Box maxW="65ch" textAlign="center">
        <Heading
          ref={headingRef}
          tabIndex={-1}
          aria-describedby={positionId}
          size="lg"
          lineHeight="tall"
          data-testid="quiz-scenario"
        >
          {question}
        </Heading>
        {note && <Text fontSize="sm" color="fg.muted" mt={2} whiteSpace="pre-line">{note}</Text>}
      </Box>

      <SimpleGrid columns={1} gap={3} w="100%">
        {options.map((opt) => {
          // Оптимистичное выделение имеет приоритет над ответом родителя (0ms lag)
          const isSelected = optimisticIndex !== null
            ? optimisticIndex === opt.originalIndex
            : selectedOption === opt.originalIndex
          return (
            <Button
              key={opt.originalIndex}
              data-testid="quiz-option"
              aria-pressed={isSelected}
              variant={isSelected ? 'solid' : 'outline'}
              colorPalette={isSelected ? 'brand' : 'gray'}
              size="lg"
              minH="56px"
              py={4}
              h="auto"
              whiteSpace="normal"
              textAlign="left"
              justifyContent="flex-start"
              onClick={() => handleSelect(opt.originalIndex)}
            >
              {isSelected && <LuCheck aria-hidden="true" />}
              <Text>{opt.text}</Text>
            </Button>
          )
        })}
        <Button
          data-testid="quiz-skip"
          aria-pressed={isSkipped}
          variant="outline"
          size="lg"
          minH="56px"
          colorPalette="gray"
          mt={2}
          onClick={() => {
            setOptimisticIndex(null)
            onSkip()
            setJustAnswered(autoAdvance)
          }}
        >
          {t('skipQuestion')}
        </Button>
        {isSkipped && <Text fontSize="sm" color="fg.muted">{t('skippedQuestion')}</Text>}
      </SimpleGrid>
      <HStack wrap="wrap" justify="center">
        <Button size="lg" minH="11" variant="ghost" disabled={!onPrevious} onClick={onPrevious}>
          {t('prev')}
        </Button>
        {!justAnswered && (
          <Button size="lg" minH="11" colorPalette="brand" disabled={isLastQuestion && !resolved} onClick={onNext}>
            {t(nextLabel)}
          </Button>
        )}
      </HStack>
      {onAutoAdvanceChange && (
        <Switch.Root
          checked={autoAdvance}
          colorPalette="brand"
          minH="11"
          onCheckedChange={({ checked }) => {
            if (!checked) { setJustAnswered(false) }
            onAutoAdvanceChange(checked)
          }}
        >
          <Switch.HiddenInput role="switch" />
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          <Switch.Label>{t('autoAdvance')}</Switch.Label>
        </Switch.Root>
      )}
      {onPause && <Button size="lg" variant="ghost" onClick={onPause}>{t('pause.action')}</Button>}
    </VStack>
  )
}
