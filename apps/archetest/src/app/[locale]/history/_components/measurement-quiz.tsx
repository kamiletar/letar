'use client'

import { Button, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useCallback, useState } from 'react'
import { type beginScaleMeasurementAction, saveScaleMeasurementAction } from '../../_actions/result-history.action'
import { QuizQuestionCard } from '../../_components/quiz-question-card'
import type { HistoryMeasurement } from './result-history'

export type MeasurementForm = NonNullable<Awaited<ReturnType<typeof beginScaleMeasurementAction>>>

export function MeasurementQuiz({ form, label, onCancel, onSaved }: {
  form: MeasurementForm
  label: string
  onCancel: () => void
  onSaved: (measurement: HistoryMeasurement) => void
}) {
  const t = useTranslations('history')
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [index, setIndex] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<'failed' | 'changed' | 'incomplete' | null>(null)
  const question = form.questions[index]
  const complete = Object.keys(answers).length === form.questions.length
  const next = useCallback(() => setIndex((current) => Math.min(current + 1, form.questions.length)), [
    form.questions.length,
  ])

  async function save() {
    setError(null)
    setSaving(true)
    try {
      const { id, scale, locale, series } = form
      const result = await saveScaleMeasurementAction({ id, scale, locale, series, answers })
      if (result.measurement) {
        onSaved(result.measurement)
      } else {
        setError(result.error)
      }
    } catch {
      setError('failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <VStack align="stretch" gap={5}>
      <HStack justify="space-between" flexWrap="wrap">
        <Heading size="lg">{label}</Heading>
        <Button variant="outline" minH="44px" disabled={saving} onClick={onCancel}>{t('exit')}</Button>
      </HStack>
      {question
        ? (
          <>
            <Text color="fg.muted">{t('progress', { current: index + 1, total: form.questions.length })}</Text>
            <QuizQuestionCard
              key={question.id}
              scenario={question.scenario}
              options={question.texts.map((text, originalIndex) => ({ text, originalIndex }))}
              questionNumber={index + 1}
              selectedOption={answers[question.id]}
              isLastQuestion={index === form.questions.length - 1}
              onAnswer={(selected) => setAnswers((previous) => ({ ...previous, [question.id]: selected }))}
              onNext={next}
              onSkip={() => {
                setAnswers((previous) => {
                  const remaining = { ...previous }
                  delete remaining[question.id]
                  return remaining
                })
                next()
              }}
            />
            {index > 0 && (
              <Button variant="ghost" alignSelf="start" minH="44px" onClick={() => setIndex(index - 1)}>
                {t('previous')}
              </Button>
            )}
          </>
        )
        : (
          <>
            <Heading size="md">{t(complete ? 'readyToSave' : 'incomplete')}</Heading>
            {!complete && <Text color="fg.muted">{t('incompleteHint')}</Text>}
            {error && <Text role="alert" color="error.fg">{t(error)}</Text>}
            <HStack flexWrap="wrap">
              <Button
                variant="outline"
                minH="44px"
                disabled={saving}
                onClick={() =>
                  setIndex(
                    complete
                      ? form.questions.length - 1
                      : form.questions.findIndex(({ id }) => !Object.hasOwn(answers, id)),
                  )}
              >
                {t(complete ? 'previous' : 'answerSkipped')}
              </Button>
              {complete && <Button colorPalette="brand" minH="44px" loading={saving} onClick={save}>{t('save')}
              </Button>}
            </HStack>
          </>
        )}
    </VStack>
  )
}
