'use client'

import { generateForm } from '@/lib/generate-form'
import { makeSchema, parseFields, type PlaygroundField, schemaCode } from '@/lib/playground'
import { Box, Button, Heading, SimpleGrid, Stack, Text, Textarea } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

import { FieldBuilder } from './field-builder'

function Preview({ fields }: { fields: PlaygroundField[] }) {
  const lang = useDemoLocale()
  const [saved, setSaved] = useState(false)
  const schema = useMemo(() => makeSchema(fields, lang), [fields, lang])
  return (
    <Box onChange={() => setSaved(false)}>
      <Form
        schema={schema}
        initialValue={Object.fromEntries(fields.map((field) => [field.name, '']))}
        onSubmit={() => setSaved(true)}
      >
        <Stack gap="4">
          {fields.map((field) => <Form.Field.String key={field.name} name={field.name} />)}
          <Form.Button.Submit>{lang === 'ru' ? 'Проверить' : 'Validate'}</Form.Button.Submit>
          <Text role="status">{saved ? (lang === 'ru' ? 'Проверка пройдена' : 'Validation passed') : ''}</Text>
        </Stack>
      </Form>
    </Box>
  )
}

const subscribe = () => () => {}

function PlaygroundExport({ source, ready }: { source: string | null; ready: boolean }) {
  const ru = useDemoLocale() === 'ru'
  const output = useRef<HTMLTextAreaElement>(null)
  const [feedback, setFeedback] = useState<{ source: string; copied: boolean } | null>(null)

  async function copy() {
    if (source === null) { return }
    try {
      await navigator.clipboard.writeText(source)
      setFeedback({ source, copied: true })
    } catch {
      if (output.current?.value === source) {
        output.current.focus()
        output.current.select()
      }
      setFeedback({ source, copied: false })
    }
  }

  const message = feedback && feedback.source === source
    ? feedback.copied
      ? ru ? 'Код скопирован.' : 'Code copied.'
      : ru
      ? 'Скопируйте выделенный код вручную.'
      : 'Copy the selected code manually.'
    : ''

  return (
    <Stack gap="3">
      <Heading size="md">{ru ? 'Исходник React · Chakra UI' : 'React · Chakra UI source'}</Heading>
      {source === null
        ? (
          <Text>
            {ru ? 'Исправьте конфигурацию, чтобы экспортировать код.' : 'Fix the configuration to export the code.'}
          </Text>
        )
        : (
          <>
            <Text>
              {ru
                ? 'Сохраните код как PlaygroundForm.tsx и выведите <PlaygroundForm /> на странице.'
                : 'Save the code as PlaygroundForm.tsx and render <PlaygroundForm /> on your page.'}
            </Text>
            <Textarea
              ref={output}
              aria-label={ru ? 'Исходник TSX' : 'TSX source'}
              value={source}
              readOnly
              wrap="off"
              fontFamily="mono"
              rows={12}
            />
          </>
        )}
      <Button variant="outline" disabled={!ready || source === null} onClick={copy}>
        {ru ? 'Копировать TSX' : 'Copy TSX'}
      </Button>
      <Text role="status">{message}</Text>
    </Stack>
  )
}

function Playground() {
  const ready = useSyncExternalStore(subscribe, () => true, () => false)
  const lang = useDemoLocale()
  const ru = lang === 'ru'
  const initial = JSON.stringify([{ name: 'name', label: ru ? 'Имя' : 'Name', type: 'text', min: 2 }], null, 2)
  const [draft, setDraft] = useState(initial)
  const [fields, setFields] = useState(() => parseFields(initial, lang))
  const [error, setError] = useState('')
  function update(input: string) {
    setDraft(input)
    try {
      setFields(parseFields(input, lang))
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }
  return (
    <Stack maxW="5xl" mx="auto" gap="5">
      <Text color="fg.muted">React · Chakra UI</Text>
      <Heading size="2xl">{ru ? 'Песочница схем' : 'Schema playground'}</Heading>
      <Text>
        {ru
          ? 'Поменяйте min с 2 на 4. Сравните «Аня» и «Анна». Данные остаются в браузере.'
          : 'Change min from 2 to 4. Try Ann and Anna. Your data stays in this browser.'}
      </Text>
      <SimpleGrid columns={{ base: 1, md: 2 }} gap="6">
        <Stack minW="0">
          <FieldBuilder fields={fields} key={JSON.stringify(fields)} update={update} disabled={!ready || !!error} />
          <label htmlFor="draft">JSON</label>
          <Textarea
            id="draft"
            disabled={!ready}
            fontFamily="mono"
            rows={10}
            value={draft}
            aria-invalid={!!error}
            aria-describedby="draft-error"
            onChange={(event) => update(event.target.value)}
          />
          <Text role="alert" id="draft-error" color="fg.error">
            {error && error + (ru ? ' Показана последняя рабочая схема.' : ' Showing the last valid schema.')}
          </Text>
          <Button variant="outline" onClick={() => update(initial)}>{ru ? 'Сбросить' : 'Reset'}</Button>
        </Stack>
        <Stack minW="0" gap="4">
          <Heading>{ru ? 'Предпросмотр' : 'Preview'}</Heading>
          <Preview key={JSON.stringify(fields)} fields={fields} />
          <Box asChild bg="bg.muted" p="4" rounded="lg" whiteSpace="pre-wrap" overflowWrap="anywhere">
            <pre>{schemaCode(fields, lang)}</pre>
          </Box>
          <PlaygroundExport
            key={error ? 'unavailable' : 'export-' + JSON.stringify(fields)}
            source={error ? null : generateForm(fields, lang)}
            ready={ready}
          />
        </Stack>
      </SimpleGrid>
    </Stack>
  )
}

export default function PlaygroundPage() {
  return (
    <DemoLocaleProvider>
      <Playground />
    </DemoLocaleProvider>
  )
}
