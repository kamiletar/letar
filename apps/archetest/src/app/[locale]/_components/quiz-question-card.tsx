'use client'

import { Box, Button, Heading, HStack, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useState } from 'react'
import { getQuestionCopy } from '../_lib/question-copy'

interface QuizQuestionCardProps {
  /** Текст вопроса */
  scenario: string
  /** Варианты ответа (уже перемешанные) */
  options: { text: string; originalIndex: number }[]
  /** Уже выбранный ответ (originalIndex) или undefined */
  selectedOption?: number
  /** После восстановления пропущенного вопроса доступен явный переход дальше. */
  canContinue?: boolean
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
  canContinue = false,
  isLastQuestion = false,
  onAnswer,
  onNext,
  onPrevious,
  onSkip,
}: QuizQuestionCardProps) {
  const t = useTranslations('quiz')
  const resolved = selectedOption !== undefined || canContinue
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

  // Авто-переход через 400ms после ответа
  useEffect(() => {
    if (!justAnswered) {
      return
    }
    const timer = setTimeout(() => {
      setJustAnswered(false)
      onNext()
    }, 400)
    return () => clearTimeout(timer)
  }, [justAnswered, onNext])

  const handleSelect = useCallback(
    (originalIndex: number) => {
      // Сначала — мгновенная локальная подсветка (0ms lag), затем ответ родителю
      setOptimisticIndex(originalIndex)
      onAnswer(originalIndex)
      setJustAnswered(true)
    },
    [onAnswer],
  )

  return (
    <VStack gap={6} w="100%">
      <Box maxW="65ch" textAlign="center">
        <Heading size="lg" lineHeight="tall" data-testid="quiz-scenario">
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
              <Text>{opt.text}</Text>
            </Button>
          )
        })}
        <Button
          data-testid="quiz-skip"
          variant="outline"
          size="lg"
          minH="56px"
          colorPalette="gray"
          mt={2}
          onClick={() => {
            setOptimisticIndex(null)
            onSkip()
            setJustAnswered(true)
          }}
        >
          {t('skipQuestion')}
        </Button>
      </SimpleGrid>
      <HStack>
        <Button size="lg" variant="ghost" disabled={!onPrevious} onClick={onPrevious}>
          {t('prev')}
        </Button>
        {!justAnswered && (
          <Button size="lg" colorPalette="brand" disabled={isLastQuestion && !resolved} onClick={onNext}>
            {t(nextLabel)}
          </Button>
        )}
      </HStack>
    </VStack>
  )
}
