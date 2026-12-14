'use client'

import { Box, Heading, Stack, Text, VStack } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useMemo, useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const buildSchema = (ru: boolean) =>
  z.object({
    title: z.string().meta({
      ui: { title: (ru ? 'Заголовок' : 'Title'), placeholder: (ru ? 'Название статьи' : 'Article title') },
    }),
    content: z.string().meta({
      ui: { title: (ru ? 'Содержание' : 'Content'), placeholder: (ru ? 'Введите текст…' : 'Write something...') },
    }),
    tags: z.string().meta({
      ui: { title: (ru ? 'Метки' : 'Tags'), placeholder: (ru ? 'через запятую' : 'comma, separated') },
    }),
  })

export default function UndoRedoDemoPage() {
  return (
    <DemoLocaleProvider>
      <Demo />
    </DemoLocaleProvider>
  )
}

function Demo() {
  const ru = useDemoLocale() === 'ru'

  const Schema = useMemo(() => buildSchema(ru), [ru])

  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <>
      <VStack gap={8} align="stretch" maxW="600px" mx="auto" py={8}>
        <Box>
          <Heading size="lg">{ru ? 'Отмена и повтор' : 'Undo / Redo'}</Heading>
          <Text color="fg.muted" mt={2}>
            {ru
              ? 'Ctrl+Z отменяет ввод в текущем поле, Ctrl+Shift+Z повторяет его.'
              : 'Ctrl+Z to undo, Ctrl+Shift+Z to redo. Use these shortcuts in the active field.'}
          </Text>
        </Box>

        <Form
          schema={Schema}
          initialValue={{ title: '', content: '', tags: '' }}
          onSubmit={(data) => setSubmitted(data)}
        >
          <Stack gap={4}>
            <Form.Field.String name="title" />
            <Form.Field.Textarea name="content" />
            <Form.Field.String name="tags" />
            <Form.DebugValues showInProduction />
            <Form.Button.Submit>{ru ? 'Сохранить' : 'Save'}</Form.Button.Submit>
          </Stack>
        </Form>

        <SubmittedDataPreview data={submitted} />
      </VStack>
    </>
  )
}
