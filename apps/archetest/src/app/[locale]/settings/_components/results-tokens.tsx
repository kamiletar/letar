'use client'

import { Box, Button, Card, Code, Heading, HStack, Text, VStack } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useFormatter, useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { z } from 'zod/v4'
import {
  createResultsTokenAction,
  listResultsTokensAction,
  revokeResultsTokenAction,
  rotateResultsTokenAction,
} from '../../_actions/results-tokens.action'

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  days: z.enum(['30', '90', '365']),
})

type Token = Extract<Awaited<ReturnType<typeof listResultsTokensAction>>, { ok: true }>['tokens'][number]

export function ResultsTokens() {
  const t = useTranslations('resultsTokens')
  const format = useFormatter()
  const [tokens, setTokens] = useState<Token[] | null>(null)
  const [secret, setSecret] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const [openedAt] = useState(Date.now)

  useEffect(() => {
    let mounted = true
    void listResultsTokensAction().then((result) => {
      if (mounted) {
        if (result.ok) {
          setTokens(result.tokens)
        } else {
          setError(true)
        }
      }
    }).catch(() => {
      if (mounted) { setError(true) }
    })
    return () => {
      mounted = false
    }
  }, [])

  async function create(input: z.infer<typeof schema>) {
    setBusy(true)
    setError(false)
    setSecret(null)
    try {
      const result = await createResultsTokenAction(input)
      if (result.ok) {
        setTokens((current) => [result.token, ...(current ?? [])])
        setSecret(result.secret)
      } else {
        setError(true)
      }
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  async function manage(id: string, operation: 'rotate' | 'revoke') {
    setBusy(true)
    setError(false)
    setSecret(null)
    try {
      if (operation === 'rotate') {
        const result = await rotateResultsTokenAction(id)
        if (result.ok) {
          setSecret(result.secret)
        } else {
          setError(true)
        }
      } else {
        const result = await revokeResultsTokenAction(id)
        if (result.ok) {
          setTokens((current) => current?.filter((token) => token.id !== id) ?? [])
        } else {
          setError(true)
        }
      }
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card.Root w="full" variant="outline">
      <Card.Body>
        <VStack align="stretch" gap="4">
          <Heading size="md">{t('title')}</Heading>
          <Text color="fg.muted">{t('description')}</Text>
          {error && <Text role="alert" color="fg.error">{t('error')}</Text>}
          {secret && (
            <Box p="3" borderWidth="1px" borderRadius="md">
              <Text role="status">{t('saveNow')}</Text>
              <Code display="block" my="2" whiteSpace="normal" overflowWrap="anywhere">{secret}</Code>
              <Button size="sm" variant="outline" onClick={() => setSecret(null)}>{t('hide')}</Button>
            </Box>
          )}
          {tokens?.map((token) => (
            <HStack key={token.id} justify="space-between" flexWrap="wrap" gap="2">
              <Box minW="0">
                <Text fontWeight="semibold" overflowWrap="anywhere">{token.name}</Text>
                <Text fontSize="sm" color="fg.muted">
                  {t('expires', { date: format.dateTime(token.expiresAt, { dateStyle: 'medium' }) })}
                </Text>
              </Box>
              <HStack flexWrap="wrap">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy || token.expiresAt.getTime() <= openedAt}
                  onClick={() => void manage(token.id, 'rotate')}
                >
                  {t('rotate')}
                </Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => void manage(token.id, 'revoke')}>
                  {t('revoke')}
                </Button>
              </HStack>
            </HStack>
          ))}
          {tokens && (
            <Form schema={schema} initialValue={{ name: '', days: '30' }} onSubmit={create}>
              <VStack align="stretch" gap="3">
                <Form.Field.String name="name" label={t('name')} required />
                <Form.Field.Select
                  name="days"
                  label={t('days')}
                  options={[
                    { value: '30', label: '30' },
                    { value: '90', label: '90' },
                    { value: '365', label: '365' },
                  ]}
                />
                <Form.Button.Submit disabled={busy}>{t('create')}</Form.Button.Submit>
              </VStack>
            </Form>
          )}
        </VStack>
      </Card.Body>
    </Card.Root>
  )
}
