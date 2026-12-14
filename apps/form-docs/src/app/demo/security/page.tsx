'use client'

import { Code, Heading, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const copyByLocale = {
  en: {
    title: 'Security Patterns Demo',
    honeypot: 'Honeypot — Bot Trap',
    honeypotSubmit: 'Send (honeypot protected)',
    rate: 'Rate Limiting',
    rateSubmit: 'Send (rate limited)',
    uploadTitle: 'Secure File Upload',
    honeypotHelp: 'A hidden field catches automated submissions.',
    rateHelp: 'Up to 3 submissions per minute.',
    uploadHelp: 'MIME check via magic bytes, EXIF removal and UUID rename.',
    file: 'Upload Document',
    upload: 'Upload',
    files: 'Files',
    noFiles: 'No files selected.',
    nameError: 'Enter a name.',
    emailError: 'Enter a valid email address.',
    messageError: 'Enter at least 10 characters.',
    name: 'Name',
    email: 'Email',
    message: 'Message',
  },
  ru: {
    title: 'Демо защитных механизмов',
    honeypot: 'Honeypot — ловушка для ботов',
    honeypotSubmit: 'Отправить с защитой Honeypot',
    rate: 'Ограничение частоты',
    rateSubmit: 'Отправить с ограничением частоты',
    uploadTitle: 'Безопасная загрузка файлов',
    honeypotHelp: 'Скрытое поле перехватывает автоматические отправки.',
    rateHelp: 'До трёх отправок в минуту.',
    uploadHelp: 'Проверка MIME по сигнатуре, удаление EXIF и назначение UUID.',
    file: 'Загрузить документ',
    upload: 'Загрузить',
    files: 'Файлы',
    noFiles: 'Файлы не выбраны.',
    nameError: 'Введите имя.',
    emailError: 'Введите действительный адрес электронной почты.',
    messageError: 'Введите не менее 10 символов.',
    name: 'Имя',
    email: 'Электронная почта',
    message: 'Сообщение',
  },
}

function makeSchema(copy: typeof copyByLocale.en) {
  return z
    .object({
      name: z
        .string()
        .trim().min(1, copy.nameError)
        .meta({ ui: { title: copy.name } }),
      email: z
        .string()
        .email(copy.emailError)
        .meta({ ui: { title: copy.email } }),
      message: z
        .string()
        .min(10, copy.messageError)
        .meta({ ui: { title: copy.message } }),
    })
    .strip()
}

const schemas = { en: makeSchema(copyByLocale.en), ru: makeSchema(copyByLocale.ru) }

function DemoContent() {
  const locale = useDemoLocale()
  const copy = copyByLocale[locale]
  const [result, setResult] = useState<string | null>(null)

  return (
    <Stack gap={8} p={8} maxW="3xl" mx="auto">
      <Heading size="2xl">{copy.title}</Heading>

      {/* Honeypot */}
      <Stack gap={4}>
        <Heading size="lg">{copy.honeypot}</Heading>
        <Text color="fg.muted">{copy.honeypotHelp}</Text>
        <Form
          initialValue={{ name: '', email: '', message: '' }}
          schema={schemas[locale]}
          honeypot={true}
          onSubmit={(data) => setResult(`${copy.honeypot}: ${JSON.stringify(data, null, 2)}`)}
        >
          <Form.Field.String name="name" />
          <Form.Field.String name="email" />
          <Form.Field.Textarea name="message" />
          <Form.Button.Submit>{copy.honeypotSubmit}</Form.Button.Submit>
        </Form>
      </Stack>

      {/* Rate Limit */}
      <Stack gap={4}>
        <Heading size="lg">{copy.rate}</Heading>
        <Text color="fg.muted">{copy.rateHelp}</Text>
        <Form
          initialValue={{ name: '', email: '', message: '' }}
          schema={schemas[locale]}
          rateLimit={{ maxSubmits: 3, windowMs: 60000 }}
          onSubmit={(data) => setResult(`${copy.rate}: ${JSON.stringify(data, null, 2)}`)}
        >
          <Form.Field.String name="name" />
          <Form.Field.String name="email" />
          <Form.Field.Textarea name="message" />
          <Form.Button.Submit>{copy.rateSubmit}</Form.Button.Submit>
        </Form>
      </Stack>

      {/* Secure Upload */}
      <Stack gap={4}>
        <Heading size="lg">{copy.uploadTitle}</Heading>
        <Text color="fg.muted">{copy.uploadHelp}</Text>
        <Form
          initialValue={{ document: [] }}
          onSubmit={(data) => {
            const files = data.document as File[]
            setResult(
              files.length ? `${copy.files}: ${files.map((f) => `${f.name} (${f.type})`).join(', ')}` : copy.noFiles,
            )
          }}
        >
          <Form.Field.FileUpload
            name="document"
            label={copy.file}
            variant="dropzone"
            security={{
              maxSize: '5MB',
              allowedTypes: ['image/jpeg', 'image/png', 'application/pdf'],
              stripMetadata: true,
              renameFile: true,
            }}
          />
          <Form.Button.Submit>{copy.upload}</Form.Button.Submit>
        </Form>
      </Stack>

      {result && (
        <Code whiteSpace="pre" p={4}>
          {result}
        </Code>
      )}
    </Stack>
  )
}

export default function SecurityDemoPage() {
  return (
    <DemoLocaleProvider>
      <DemoContent />
    </DemoLocaleProvider>
  )
}
