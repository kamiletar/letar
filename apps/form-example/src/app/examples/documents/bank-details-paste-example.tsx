'use client'

import { ArticleLink } from '@/components/article-link'
import { Button, Code, Heading, HStack, Link, Stack, Text } from '@chakra-ui/react'
import { BankDetailsDemo } from '@forms-demo/bank-details-demo'
import { FormI18nProvider } from '@letar/forms'
import { useState } from 'react'

const sample = [
  'Получатель: Учебный получатель',
  'КПП: 000001000',
  'БИК: 040000000',
  'БИК: 040000001',
  'р/с: 00000000000000000000',
  'к/с: 30100000000000000006',
].join('\n')

export function BankDetailsPasteExample({ ready }: { ready: boolean }) {
  const [attempt, setAttempt] = useState(0)

  return (
    <Stack asChild gap={4} borderTopWidth="1px" pt={6} scrollMarginTop={20}>
      <section id="roadmap-paste-details" aria-labelledby="roadmap-paste-details-title" inert={!ready}>
        <Heading id="roadmap-paste-details-title" size="md">Paste bank details</Heading>
        <Text color="fg.muted">
          Enter a recipient name below, then paste this fictional sample. Choose BIK 040000000 to validate both
          accounts. Review the selected fields before applying them. The data stays on this page.
        </Text>
        <Code as="pre" whiteSpace="pre-wrap" overflowWrap="anywhere" display="block" p={3}>{sample}</Code>
        <FormI18nProvider locale="en">
          <BankDetailsDemo key={attempt} locale="en" ready={ready} enablePaste />
        </FormI18nProvider>
        <HStack gap={4} wrap="wrap">
          <Button type="button" variant="outline" onClick={() => setAttempt((previous) => previous + 1)}>
            Start over
          </Button>
          <ArticleLink guidePath="guides/russian-documents#bank-details-paste" label="Read the bank details guide" />
          <Link
            href="https://github.com/kamiletar/letar/blob/main/libs/forms/demo/bank-details-paste.tsx"
            target="_blank"
            rel="noopener noreferrer"
            fontSize="sm"
          >
            View the paste source
          </Link>
        </HStack>
      </section>
    </Stack>
  )
}
