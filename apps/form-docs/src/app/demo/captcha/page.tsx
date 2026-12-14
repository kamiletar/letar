'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Box, Code, Heading, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'

import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const copyByLocale = {
  en: {
    title: 'CAPTCHA Demo',
    description:
      'Form with CAPTCHA protection. Supports Cloudflare Turnstile, reCAPTCHA, hCaptcha, and Yandex SmartCaptcha.',
    hint: 'CAPTCHA requires a valid site key. This example shows the layout without contacting a CAPTCHA provider.',
    email: 'Email',
    message: 'Message',
    emailError: 'Enter a valid email address.',
    messageError: 'Enter at least 10 characters.',
    send: 'Send',
  },
  ru: {
    title: 'Демо CAPTCHA',
    description: 'Форма с CAPTCHA. Поддерживаются Cloudflare Turnstile, reCAPTCHA, hCaptcha и Яндекс SmartCaptcha.',
    hint: 'Для CAPTCHA нужен действительный ключ сайта. Этот пример показывает форму без обращения к сервису CAPTCHA.',
    email: 'Электронная почта',
    message: 'Сообщение',
    emailError: 'Введите действительный адрес электронной почты.',
    messageError: 'Введите не менее 10 символов.',
    send: 'Отправить',
  },
}

function makeSchema(copy: typeof copyByLocale.en) {
  return z
    .object({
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
  const [result, setResult] = useState<Record<string, unknown> | null>(null)

  return (
    <Box maxW="600px" mx="auto" py={8} px={4}>
      <Stack gap={6}>
        <Heading size="xl">{copy.title}</Heading>
        <Text color="fg.muted">
          {copy.description}
        </Text>
        <Text color="fg.subtle" fontSize="sm">
          {copy.hint}
        </Text>

        <Form
          schema={schemas[locale]}
          initialValue={{ email: '', message: '' }}
          onSubmit={(data) => setResult(data as Record<string, unknown>)}
        >
          <Form.Field.String name="email" />
          <Form.Field.Textarea name="message" />
          {/* <Form.Captcha provider="turnstile" siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} /> */}
          <Form.Button.Submit>{copy.send}</Form.Button.Submit>
        </Form>

        {result && (
          <Box p={4} bg="green.subtle" borderRadius="md">
            <Text fontWeight="bold" mb={2}>
              {demoCopy[locale].submitted}
            </Text>
            <Code whiteSpace="pre-wrap">{JSON.stringify(result, null, 2)}</Code>
          </Box>
        )}
      </Stack>
    </Box>
  )
}

export default function CaptchaDemoPage() {
  return (
    <DemoLocaleProvider>
      <DemoContent />
    </DemoLocaleProvider>
  )
}
