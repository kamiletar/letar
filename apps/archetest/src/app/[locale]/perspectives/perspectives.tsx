'use client'

import { Box, Button, Grid, Heading, Input, NativeSelect, Text, VStack } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import { CopyChoice } from '../_components/copy-choice'
import { getCharacterReading } from '../_data/character-readings'
import { compareViews, decodeView, encodeView, frequencies, VIEW_CODES } from '../_lib/perspectives'

type Role = 'me' | 'observer'
export function Perspectives() {
  const t = useTranslations('journey')
  const [role, setRole] = useState<Role>()
  return (
    <>
      <Text color="fg.muted">{t('rules')}</Text>
      <Grid templateColumns={{ sm: '1fr 1fr' }} gap="3">
        {(['me', 'observer'] as const).map((r) => (
          <Button
            key={r}
            aria-pressed={r === role}
            variant={r === role ? 'solid' : 'outline'}
            colorPalette="brand"
            minH="48px"
            whiteSpace="normal"
            onClick={() => setRole(r)}
          >
            {t(r)}
          </Button>
        ))}
      </Grid>
      {role && <ObservationSheet key={role} owner={role === 'me'} reset={() => setRole(undefined)} />}
    </>
  )
}

function ObservationSheet({ owner, reset }: { owner: boolean; reset: () => void }) {
  const t = useTranslations('journey')
  const locale = useLocale()
  const [mine, setMine] = useState('0'.repeat(VIEW_CODES.length))
  const [input, setInput] = useState('')
  const [consent, setConsent] = useState(false)
  const [show, setShow] = useState(false)
  const url = window.location.origin + window.location.pathname
  const code = encodeView(mine)
  const other = decodeView(input)
  const rows = other && consent && show ? compareViews(mine, other) : []
  const labels = VIEW_CODES.map((c) => {
    const reading = getCharacterReading(c, locale)!
    return owner ? t('first', { action: reading.observe }) : t('third', { action: reading.observer })
  })
  function invalidate() {
    setConsent(false)
    setShow(false)
  }
  return (
    <VStack gap="4" align="stretch" data-print-hide="">
      {owner && (
        <VStack bg="bg.subtle" borderRadius="xl" p="4" align="start" gap="3">
          <Text>{t('invite')}</Text>
          <Text color="brand.fg" userSelect="all">{url}</Text>
          <CopyChoice value={url} />
        </VStack>
      )}
      {labels.map((label, i) => (
        <Grid
          key={label}
          templateColumns={{ md: '1fr 13rem' }}
          gap="3"
          alignItems="center"
          borderBottomWidth="1px"
          pb="4"
        >
          <Text>
            <Text as="span" color="accent.fg" fontWeight="medium">{i + 1}.</Text> {label}
          </Text>
          <NativeSelect.Root>
            <NativeSelect.Field
              aria-label={label}
              value={mine[i]}
              onChange={(e) => {
                setMine(mine.slice(0, i) + e.target.value + mine.slice(i + 1))
                invalidate()
              }}
              minH="44px"
            >
              {frequencies.map((f, index) => <option key={f} value={index}>{t(f)}</option>)}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Grid>
      ))}
      {owner && (
        <>
          <Text fontWeight="medium">{t('code')}</Text>
          <Input
            autoComplete="off"
            spellCheck={false}
            aria-label={t('code')}
            value={input}
            maxLength={32}
            placeholder="AT1-•••••-•••••"
            onChange={(e) => {
              setInput(e.target.value)
              invalidate()
            }}
          />
          {input && !other && <Text role="alert" color="warning.fg">{t('invalid')}</Text>}
        </>
      )}
      {!code && <Text>{t('one')}</Text>}
      <Box asChild cursor="pointer" py="2">
        <label>
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => {
              setConsent(e.target.checked)
              setShow(false)
            }}
          />{' '}
          {t(owner ? 'allow' : 'agree')}
        </label>
      </Box>
      <Button
        colorPalette="brand"
        minH="48px"
        whiteSpace="normal"
        disabled={!code || !consent || (owner && !other)}
        onClick={() => setShow(true)}
      >
        {t(owner ? 'open' : 'getCode')}
      </Button>
      {show && consent && (
        <Box data-perspectives-result="" aria-live="polite" bg="bg.subtle" borderRadius="xl" p={{ base: 4, md: 6 }}>
          {owner && other
            ? (
              <>
                <Heading asChild size="xl">
                  <h2>{t('report')}</h2>
                </Heading>
                {rows.length ? <Text my="3">{t('prompt')}</Text> : <Text>{t('none')}</Text>}
                {[true, false].map((same) => {
                  const items = rows.filter((r) => r.same === same)
                  return items.length
                    ? (
                      <Box key={String(same)} mt="5">
                        <Heading asChild size="md" color="brand.fg">
                          <h3>{t(same ? 'same' : 'different')}</h3>
                        </Heading>
                        {items.map(({ index }) => (
                          <Box key={index} mt="3">
                            <Text>{labels[index]}</Text>
                            <Text fontWeight="medium">
                              {t('both', {
                                mine: t(frequencies[Number(mine[index])]),
                                theirs: t(frequencies[Number(other[index])]),
                              })}
                            </Text>
                          </Box>
                        ))}
                      </Box>
                    )
                    : null
                })}
              </>
            )
            : (
              <>
                <Text fontWeight="semibold" fontSize="xl" mb="3" userSelect="all">{code}</Text>
                <CopyChoice value={code} />
              </>
            )}
        </Box>
      )}
      <Button variant="outline" whiteSpace="normal" minH="44px" onClick={reset}>{t('clear')}</Button>
    </VStack>
  )
}
