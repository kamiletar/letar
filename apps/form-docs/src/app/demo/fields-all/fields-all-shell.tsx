'use client'

import { Box, Button, Heading, HStack, Link, Stack, Text } from '@chakra-ui/react'
import { useSearchParams } from 'next/navigation'
import { type ReactNode, useRef, useState } from 'react'
import { useDemoLocale } from '../_components/demo-locale'

const shellCopy = {
  en: {
    title: 'Field gallery',
    navigation: 'Demo navigation',
    docs: 'Documentation',
    catalog: 'Field catalog',
    source: 'Source code',
    copy: 'Copy code',
    copied: 'Code copied',
    denied: 'Copy the selected code manually.',
  },
  ru: {
    title: 'Интерактивный каталог полей',
    navigation: 'Навигация по демо',
    docs: 'К документации',
    catalog: 'Каталог полей',
    source: 'Исходный код',
    copy: 'Копировать код',
    copied: 'Код скопирован',
    denied: 'Скопируйте выделенный код вручную.',
  },
}

export function FieldsAllShell({ children, source }: { children: ReactNode; source: string }) {
  const locale = useDemoLocale()
  const embedded = useSearchParams().get('embed') === '1'
  const copy = shellCopy[locale]
  const [feedback, setFeedback] = useState<'copied' | 'denied' | null>(null)
  const sourceRef = useRef<HTMLElement>(null)

  if (embedded) { return children }

  async function copySource() {
    setFeedback(null)
    try {
      await navigator.clipboard.writeText(source)
      setFeedback('copied')
    } catch {
      const code = sourceRef.current
      const selection = window.getSelection()
      if (code && selection) {
        const range = document.createRange()
        range.selectNodeContents(code)
        selection.removeAllRanges()
        selection.addRange(range)
      }
      setFeedback('denied')
    }
  }

  return (
    <Stack asChild maxW="3xl" minW={0} mx="auto" gap="6">
      <main>
        <Stack asChild gap="2">
          <header>
            <Heading asChild size="xl">
              <h1>{copy.title}</h1>
            </Heading>
            <Text textStyle="sm" color="fg.muted">React · Chakra UI</Text>
            <HStack asChild flexWrap="wrap" gap="4">
              <nav aria-label={copy.navigation}>
                <Link href={`/${locale}/docs`} textDecoration="underline">{copy.docs}</Link>
                <Link href={`/${locale}/docs/fields`} textDecoration="underline">{copy.catalog}</Link>
              </nav>
            </HStack>
          </header>
        </Stack>
        <Box asChild p="3" borderWidth="1px" rounded="md">
          <details>
            <Box asChild cursor="pointer" fontWeight="semibold">
              <summary>{copy.source}</summary>
            </Box>
            <Stack mt="3" gap="2" align="start">
              <Button type="button" onClick={copySource} variant="outline" size="sm">
                {copy.copy}
              </Button>
              <Box asChild maxW="full" w="full" maxH="72" overflow="auto" p="3" bg="bg.subtle" rounded="md">
                <pre tabIndex={0} aria-label={copy.source}><code ref={sourceRef}>{source}</code></pre>
              </Box>
              <Text role="status" textStyle="sm">{feedback ? copy[feedback] : null}</Text>
            </Stack>
          </details>
        </Box>
        {children}
      </main>
    </Stack>
  )
}
