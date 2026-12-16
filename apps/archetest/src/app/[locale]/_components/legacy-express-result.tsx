'use client'

import { Button, Heading, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { submitQuizAction } from '../_actions/quiz.action'
import { getQuizSignInHref } from '../_lib/quiz-navigation'
import { clearLegacyExpressResult, type PendingQuiz, readLegacyExpressResult } from '../_lib/quiz-pending'

export function LegacyExpressResult({ isAuthenticated }: { isAuthenticated: boolean }) {
  const t = useTranslations('quiz.legacyResult')
  const locale = useLocale() === 'en' ? 'en' : 'ru'
  const router = useRouter()
  const [result, setResult] = useState<PendingQuiz | null>(null)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  useEffect(() => {
    // Доступ к локальным ответам возможен только после гидратации.
    // oxlint-disable-next-line react/set-state-in-effect
    setResult(readLegacyExpressResult())
  }, [])

  if (status === 'saved') { return <Text role="status">{t('saved')}</Text> }
  if (!result) { return null }

  async function save() {
    const current = readLegacyExpressResult()
    if (!current || current.seed !== result?.seed) {
      setResult(current)
      return
    }
    setStatus('saving')
    try {
      const submission = await submitQuizAction({
        seed: current.seed,
        mode: 'express',
        bankVersion: current.bankVersion ?? 3,
        answers: current.answers,
        locale,
      })
      if (!submission.data) {
        setStatus('error')
        return
      }
      clearLegacyExpressResult(current.seed)
      setStatus('saved')
      router.refresh()
    } catch {
      setStatus('error')
    }
  }

  return (
    <VStack id="quiz-saved-result" gap={3} maxW="lg" w="full" borderWidth="1px" rounded="lg" p={4}>
      <Heading size="sm">{t('title')}</Heading>
      <Text fontSize="sm" color="fg.muted">{t('description')}</Text>
      {isAuthenticated
        ? <Button onClick={save} loading={status === 'saving'}>{t('save')}</Button>
        : (
          <Button asChild>
            <a href={getQuizSignInHref(locale, 'saved-result')}>{t('signIn')}</a>
          </Button>
        )}
      {status === 'error' && <Text role="alert">{t('error')}</Text>}
    </VStack>
  )
}
