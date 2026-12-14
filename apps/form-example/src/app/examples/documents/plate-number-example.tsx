'use client'

import { ArticleLink } from '@/components/article-link'
import { Button, Code, Heading, HStack, Stack, Text } from '@chakra-ui/react'
import { Form, FormI18nProvider } from '@letar/forms'
import { zRu } from '@letar/forms/validators/ru'
import { useState } from 'react'
import { z } from 'zod/v4'

const plateSchema = z.object({ plateNumber: zRu.plateNumber() })
const emptyPlate = { plateNumber: '' }
const source = `import { Form } from '@letar/forms'
import { zRu } from '@letar/forms/validators/ru'
import { useState } from 'react'
import { z } from 'zod/v4'

const schema = z.object({ plateNumber: zRu.plateNumber() })

export function PlateNumberForm() {
  const [submitted, setSubmitted] = useState('')

  return (
    <>
      <Form
        initialValue={{ plateNumber: '' }}
        schema={schema}
        onSubmit={({ plateNumber }) => setSubmitted(plateNumber)}
      >
        <Form.Document.PlateNumber name="plateNumber" label="Plate number" />
        <Form.Button.Submit>Check plate</Form.Button.Submit>
      </Form>
      <output aria-label="Canonical plate">{submitted}</output>
    </>
  )
}`

export function PlateNumberExample({ ready }: { ready: boolean }) {
  const [attempt, setAttempt] = useState(0)
  const [canonical, setCanonical] = useState('')

  function startOver() {
    setAttempt((current) => current + 1)
    setCanonical('')
  }

  return (
    <Stack asChild gap={4} borderTopWidth="1px" pt={6} scrollMarginTop={20}>
      <section id="roadmap-plate-number" aria-labelledby="roadmap-plate-number-title" inert={!ready}>
        <Heading id="roadmap-plate-number-title" size="md">Vehicle registration plate</Heading>
        <Text color="fg.muted">
          Type or paste the sample <Code>A 123 ВC 77</Code>, then choose Check plate. The field displays{' '}
          <Code>А 123 ВС 77</Code> and submits <Code>А123ВС77</Code>. Replace the region <Code>77</Code> with{' '}
          <Code>799</Code> and check again.
        </Text>
        <Text color="fg.muted">
          The check covers the standard Russian passenger vehicle format with two or three region digits. Unsupported
          characters stay in the field for correction. The check runs on this page.
        </Text>
        <FormI18nProvider locale="en">
          <Form
            key={attempt}
            initialValue={emptyPlate}
            schema={plateSchema}
            onSubmit={({ plateNumber }) => setCanonical(plateNumber)}
          >
            <Form.Document.PlateNumber name="plateNumber" label="Plate number" />
            <Form.Watch field="plateNumber" onChange={() => setCanonical('')} />
            <Button
              type="submit"
              alignSelf="start"
              _focus={{ outline: '2px solid', outlineColor: 'fg', outlineOffset: '2px' }}
            >
              Check plate
            </Button>
          </Form>
        </FormI18nProvider>
        <HStack flexWrap="wrap">
          <Text color="fg.muted">Canonical plate</Text>
          <Code asChild>
            <output aria-label="Canonical plate">{canonical}</output>
          </Code>
        </HStack>
        <Button type="button" variant="outline" alignSelf="start" onClick={startOver}>Start over</Button>
        <ArticleLink guidePath="guides/masks#plate-number" label="Read the plate number guide" />
        <details>
          <summary>View plate number source</summary>
          <Code asChild display="block" whiteSpace="pre-wrap" overflowWrap="anywhere" p={3}>
            <pre>{source}</pre>
          </Code>
        </details>
      </section>
    </Stack>
  )
}
