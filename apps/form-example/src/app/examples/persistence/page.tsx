'use client'

import { PageH1 } from '@/components/page-h1'
import { Badge, Button, Code, HStack, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useCallback, useEffect, useState } from 'react'
import { z } from 'zod/v4'
import { useDemoReady } from '../use-demo-ready'
import { AutomaticDraftExample } from './automatic-draft-example'

const STORAGE_KEY = 'form-example-persistence'
const storageFailure = 'Browser storage is unavailable. Your edits are still in the form.'

const Schema = z.object({
  title: z.string().meta({ ui: { title: 'Title', placeholder: 'My draft article' } }),
  category: z.enum(['tech', 'design', 'business']).meta({ ui: { title: 'Category' } }),
  content: z.string().meta({ ui: { title: 'Content', placeholder: 'Write your article...' } }),
  published: z.boolean().meta({ ui: { title: 'Published' } }),
})

type FormData = z.infer<typeof Schema>

const defaultValues: FormData = { title: '', category: 'tech', content: '', published: false }

const categoryOptions = [
  { value: 'tech', label: 'Technology' },
  { value: 'design', label: 'Design' },
  { value: 'business', label: 'Business' },
]

export default function PersistencePage() {
  const ready = useDemoReady()
  const [initialValue, setInitialValue] = useState<FormData>(defaultValues)
  const [hasSaved, setHasSaved] = useState(false)
  const [status, setStatus] = useState('')
  const [key, setKey] = useState(0)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (!saved) { return }
      const draft = Schema.safeParse(JSON.parse(saved))
      if (!draft.success) {
        // oxlint-disable-next-line react/set-state-in-effect
        setStatus('Saved draft could not be restored.')
        return
      }
      setInitialValue(draft.data)
      setHasSaved(true)
      setKey((value) => value + 1)
      setStatus('Draft restored from this browser.')
    } catch (error) {
      setStatus(error instanceof SyntaxError ? 'Saved draft could not be restored.' : storageFailure)
    }
  }, [])

  const handleClear = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY)
      setInitialValue(defaultValues)
      setHasSaved(false)
      setKey((k) => k + 1)
      setStatus('Draft cleared.')
    } catch {
      setStatus(storageFailure)
    }
  }, [])

  return (
    <Stack inert={!ready} gap={6}>
      <div>
        <PageH1 size="lg">Form Persistence</PageH1>
        <Text color="fg.muted">
          Form data is saved to <Code>localStorage</Code>{' '}
          on submit. Click "Save Draft" to persist, then refresh the page — your data is restored!
        </Text>
      </div>

      <HStack>
        <Badge colorPalette={hasSaved ? 'green' : 'gray'} size="lg">
          {hasSaved ? 'Draft saved' : 'No saved draft'}
        </Badge>
        {hasSaved && (
          <Button size="sm" variant="outline" onClick={handleClear}>
            Clear Draft
          </Button>
        )}
      </HStack>
      <Text role="status" minH="1.5em">{status}</Text>

      <Form
        key={key}
        schema={Schema}
        initialValue={initialValue}
        onSubmit={async (data) => {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
            setHasSaved(true)
            setStatus('Draft saved in this browser.')
          } catch {
            setStatus(storageFailure)
          }
        }}
      >
        <Stack gap={4}>
          <Form.Field.String name="title" />
          <Form.Field.Select name="category" options={categoryOptions} />
          <Form.Field.Textarea name="content" />
          <Form.Field.Switch name="published" />
          <Form.DebugValues showInProduction />
          <Form.Button.Submit>Save Draft</Form.Button.Submit>
        </Stack>
      </Form>
      <AutomaticDraftExample />
    </Stack>
  )
}
