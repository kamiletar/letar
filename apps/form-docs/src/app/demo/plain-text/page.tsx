'use client'

import { Button, Container, Heading, HStack, Stack, Text } from '@chakra-ui/react'
import { createForm } from '@letar/forms'
import { FieldPlainText, type PlainTextEditorHandle, type PlainTextHistoryState } from '@letar/forms/plain-text'
import { useRef, useState } from 'react'
import { z } from 'zod/v4'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const DemoForm = createForm({ extraFields: { PlainText: FieldPlainText } })
const labels = {
  en: {
    title: 'PlainText · Editing and history',
    description: 'A blank line separates stanzas. Pasting keeps plain text, and saving preserves undo history.',
    undo: 'Undo',
    redo: 'Redo',
    dash: 'Insert an em dash',
    editor: 'Text',
    save: 'Save',
    saved: 'Saved text',
    initial: 'First line\n\nSecond stanza',
    empty: 'Enter text.',
    tooLong: 'Use no more than 100,000 characters.',
  },
  ru: {
    title: 'PlainText · Редактирование и история',
    description: 'Пустая строка разделяет строфы. Вставка сохраняет обычный текст, а после сохранения доступна отмена.',
    undo: 'Отменить',
    redo: 'Повторить',
    dash: 'Вставить длинное тире',
    editor: 'Текст',
    save: 'Сохранить',
    saved: 'Сохранённый текст',
    initial: 'Первая строка\n\nВторая строфа',
    empty: 'Введите текст.',
    tooLong: 'Используйте не больше 100 000 символов.',
  },
}

function makeSchema(copy: typeof labels.en) {
  return z.object({ text: z.string().min(1, copy.empty).max(100000, copy.tooLong) }).strip()
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

function PlainTextDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const editor = useRef<PlainTextEditorHandle>(null)
  const [history, setHistory] = useState<PlainTextHistoryState>({
    canUndo: false,
    canRedo: false,
    undoDepth: 0,
    redoDepth: 0,
  })
  const [saved, setSaved] = useState('')
  return (
    <Container maxW="3xl" py={6}>
      <Stack gap={4}>
        <Heading asChild size="xl">
          <h1>{copy.title}</h1>
        </Heading>
        <Text>
          {copy.description}
        </Text>
        <DemoForm
          schema={schemas[locale]}
          initialValue={{ text: copy.initial }}
          onSubmit={(value) => setSaved(value.text)}
        >
          <HStack gap={2} mb={3} wrap="wrap">
            <Button
              type="button"
              minH="44px"
              disabled={!history.canUndo}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => editor.current?.undo()}
            >
              {copy.undo}
            </Button>
            <Button
              type="button"
              minH="44px"
              disabled={!history.canRedo}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => editor.current?.redo()}
            >
              {copy.redo}
            </Button>
            <Button
              type="button"
              minH="44px"
              aria-label={copy.dash}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => {
                editor.current?.insertText('—')
                editor.current?.focus()
              }}
            >
              —
            </Button>
          </HStack>
          <DemoForm.Field.PlainText
            name="text"
            label={copy.editor}
            minHeight="320px"
            editorRef={editor}
            onHistoryChange={setHistory}
          />
          <DemoForm.Errors />
          <DemoForm.Button.Submit>{copy.save}</DemoForm.Button.Submit>
        </DemoForm>
        {saved && (
          <Text asChild whiteSpace="pre-wrap">
            <output aria-label={copy.saved}>{saved}</output>
          </Text>
        )}
      </Stack>
    </Container>
  )
}

export default function PlainTextDemoPage() {
  return (
    <DemoLocaleProvider>
      <PlainTextDemo />
    </DemoLocaleProvider>
  )
}
