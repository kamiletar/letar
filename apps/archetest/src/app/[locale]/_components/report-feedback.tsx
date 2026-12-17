'use client'
import { Box, Button, NativeSelect, Text, VStack } from '@chakra-ui/react'
import { trackEvent } from '@letar/analytics'
import { useAnalyticsConsent } from '@letar/ui/use-analytics-consent'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { CopyChoice } from './copy-choice'

const questions = ['recognition', 'discovery', 'intent', 'mismatch'] as const
const answers = ['skip', 'yes', 'partly', 'no'] as const
const topics = ['skip', 'fits', 'story', 'strengths', 'trap', 'steps'] as const
export function ReportFeedback() {
  const t = useTranslations('journey')
  const consent = useAnalyticsConsent('archetest')
  const [choices, setChoices] = useState<Record<string, number>>({})
  const [sent, setSent] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const selected = questions.flatMap((key) => {
    const value = (key === 'mismatch' ? topics : answers)[choices[key] ?? 0]
    return value && value !== 'skip' ? [{ key, value }] : []
  })
  const text = selected.map(({ key, value }) => t(key) + ' ' + t(value)).join('\n')
  const ready = consent && !blocked && typeof window !== 'undefined'
    && typeof (window as { umami?: { track?: unknown } }).umami?.track === 'function'
  if (sent) { return <Text role="status">{t('sent')}</Text> }
  return (
    <VStack align="start" gap="3" maxW="60ch">
      {questions.map((key) => (
        <Box key={key} w="full">
          <Text mb="1">{t(key)}</Text>
          <NativeSelect.Root>
            <NativeSelect.Field
              aria-label={t(key)}
              value={choices[key] ?? 0}
              onChange={(e) => setChoices({ ...choices, [key]: Number(e.target.value) })}
            >
              {(key === 'mismatch' ? topics : answers).map((value, i) => (
                <option key={value} value={i}>{t(value)}</option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Box>
      ))}
      <Text color="fg.muted">{t(ready ? 'privacy' : 'manual')}</Text>
      {ready
        ? (
          <Button
            colorPalette="brand"
            disabled={!text}
            onClick={() => {
              if (!text || !consent) { return }
              try {
                if (!('umami' in window) || !window.umami) {
                  setBlocked(true)
                  return
                }
                trackEvent('report-feedback', Object.fromEntries(selected.map(({ key, value }) => [key, value])))
                setSent(true)
              } catch {
                setBlocked(true)
              }
            }}
          >
            {t('send')}
          </Button>
        )
        : text && (
          <>
            <Text whiteSpace="pre-line" userSelect="text">{text}</Text>
            <CopyChoice key={text} value={text} />
          </>
        )}
    </VStack>
  )
}
