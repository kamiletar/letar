'use client'

import { Box, Heading, Text, VStack } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { z } from 'zod/v4'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const copyByLocale = {
  en: {
    title: 'Form Templates',
    description: 'Auto-generated forms from schema using FromSchema and FromTemplate.',
    subtitle: 'FromSchema — auto-generated form',
    namePlaceholder: 'Your name',
    messagePlaceholder: 'Your message...',
    nameError: 'Enter at least 2 characters.',
    emailError: 'Enter a valid email address.',
    messageError: 'Enter at least 10 characters.',
    send: 'Send',
    name: 'Name',
    email: 'Email',
    phone: 'Phone',
    message: 'Message',
  },
  ru: {
    title: 'Шаблоны форм',
    description: 'Создание форм из схем с помощью FromSchema и FromTemplate.',
    subtitle: 'FromSchema — форма, созданная из схемы',
    namePlaceholder: 'Ваше имя',
    messagePlaceholder: 'Ваше сообщение…',
    nameError: 'Введите не менее 2 символов.',
    emailError: 'Введите действительный адрес электронной почты.',
    messageError: 'Введите не менее 10 символов.',
    send: 'Отправить',
    name: 'Имя',
    email: 'Электронная почта',
    phone: 'Телефон',
    message: 'Сообщение',
  },
}

function makeSchema(copy: typeof copyByLocale.en) {
  return z.object({
    name: z
      .string()
      .min(2, copy.nameError)
      .meta({ ui: { title: copy.name, placeholder: copy.namePlaceholder } }),
    email: z
      .string()
      .email(copy.emailError)
      .meta({ ui: { title: copy.email, placeholder: 'email@example.com' } }),
    phone: z
      .string()
      .optional()
      .meta({ ui: { title: copy.phone, placeholder: '+7 (999) 000-00-00' } }),
    message: z
      .string()
      .min(10, copy.messageError)
      .meta({ ui: { title: copy.message, placeholder: copy.messagePlaceholder } }),
  })
}

const schemas = { en: makeSchema(copyByLocale.en), ru: makeSchema(copyByLocale.ru) }

function DemoContent() {
  const locale = useDemoLocale()
  const copy = copyByLocale[locale]
  return (
    <VStack gap={8} align="stretch" maxW="600px" mx="auto" py={8}>
      <Box>
        <Heading size="lg">{copy.title}</Heading>
        <Text color="fg.muted" mt={2}>
          {copy.description}
        </Text>
      </Box>

      <Box>
        <Heading size="sm" mb={3}>
          {copy.subtitle}
        </Heading>
        <Form.FromSchema
          schema={schemas[locale]}
          initialValue={{ name: '', email: '', phone: '', message: '' }}
          onSubmit={async () => {
            /* noop */
          }}
          submitLabel={copy.send}
        />
      </Box>
    </VStack>
  )
}

export default function FormTemplatesDemoPage() {
  return (
    <DemoLocaleProvider>
      <DemoContent />
    </DemoLocaleProvider>
  )
}
