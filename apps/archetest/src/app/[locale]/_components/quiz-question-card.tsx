'use client'

import { Box, SimpleGrid, Switch, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { LuArrowLeft, LuArrowRight, LuCheck, LuPause } from 'react-icons/lu'
import { getQuestionCopy } from '../_lib/question-copy'
import styles from './entry.module.css'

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
  const headingId = useId()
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
    <VStack gap={5} w="100%" align="stretch">
      <Box>
        <h1
          className="hz-title"
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          aria-describedby={positionId}
          data-testid="quiz-scenario"
        >
          {question}
        </h1>
        {note && <Text fontSize="sm" color="fg.muted" mt={2} whiteSpace="pre-line">{note}</Text>}
      </Box>

      <SimpleGrid role="group" aria-labelledby={headingId} columns={1} gap="3" w="100%">
        {options.map((opt) => {
          // Оптимистичное выделение имеет приоритет над ответом родителя (0ms lag)
          const isSelected = optimisticIndex !== null
            ? optimisticIndex === opt.originalIndex
            : selectedOption === opt.originalIndex
          return (
            <button
              type="button"
              key={opt.originalIndex}
              data-testid="quiz-option"
              aria-pressed={isSelected}
              className={`hz-choice ${styles.answer}`}
              onClick={() => handleSelect(opt.originalIndex)}
            >
              <span className={styles.indicator} aria-hidden="true">{isSelected && <LuCheck />}</span>
              {opt.text}
            </button>
          )
        })}
      </SimpleGrid>
      <div className={`hz-row ${styles.navigation}`}>
        <button
          type="button"
          className="hz-chip"
          data-testid="quiz-skip"
          aria-pressed={isSkipped}
          onClick={() => {
            setOptimisticIndex(null)
            onSkip()
            setJustAnswered(autoAdvance)
          }}
        >
          {isSkipped && <LuCheck aria-hidden />}
          {t('skipQuestion')}
        </button>
        <button type="button" className="hz-chip" disabled={!onPrevious} onClick={onPrevious}>
          <LuArrowLeft aria-hidden />
          {t('prev')}
        </button>
        {!justAnswered && (
          <button
            type="button"
            className="hz-button"
            disabled={isLastQuestion && !resolved}
            onClick={onNext}
          >
            {t(nextLabel)} <LuArrowRight aria-hidden />
          </button>
        )}
      </div>
      {isSkipped && <p className="hz-note" role="status">{t('skippedQuestion')}</p>}
      {(onAutoAdvanceChange || onPause) && (
        <div className={`hz-row ${styles.tools}`}>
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
              <Switch.Control
                borderWidth="1px"
                borderColor="var(--hz-outline)"
                _checked={{ borderColor: 'var(--hz-action)' }}
              >
                <Switch.Thumb />
              </Switch.Control>
              <Switch.Label>{t('autoAdvance')}</Switch.Label>
            </Switch.Root>
          )}
          {onPause && (
            <button type="button" className="hz-link" onClick={onPause}>
              <LuPause aria-hidden />
              {t('pause.action')}
            </button>
          )}
        </div>
      )}
    </VStack>
  )
}
