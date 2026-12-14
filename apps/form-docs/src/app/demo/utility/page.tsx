'use client'

import { Box, Code, Heading, HStack, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useMemo, useState } from 'react'
import { z } from 'zod/v4'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const buildSchema = (ru: boolean) =>
  z
    .object({
      firstName: z
        .string()
        .min(1, ru ? 'Обязательное поле' : 'Required')
        .meta({ ui: { title: (ru ? 'Имя' : 'First Name') } }),
      lastName: z
        .string()
        .min(1, ru ? 'Обязательное поле' : 'Required')
        .meta({ ui: { title: (ru ? 'Фамилия' : 'Last Name') } }),
      email: z
        .string()
        .email(ru ? 'Проверьте адрес почты' : 'Check your email address')
        .meta({ ui: { title: (ru ? 'Электронная почта' : 'Email') } }),
      phone: z
        .string()
        .optional()
        .meta({ ui: { title: (ru ? 'Телефон' : 'Phone') } }),
      type: z.enum(['individual', 'company']).meta({
        ui: {
          title: (ru ? 'Тип клиента' : 'Client Type'),
          options: [
            { value: 'individual', label: (ru ? 'Физлицо' : 'Individual') },
            { value: 'company', label: (ru ? 'Юрлицо' : 'Company') },
          ],
        },
      }),
      companyName: z
        .string()
        .optional()
        .meta({ ui: { title: (ru ? 'Название организации' : 'Company Name') } }),
      utm_source: z.string().optional(),
      referralCode: z.string().optional(),
    })
    .strip()

export default function UtilityDemoPage() {
  return (
    <DemoLocaleProvider>
      <Demo />
    </DemoLocaleProvider>
  )
}

function Demo() {
  const ru = useDemoLocale() === 'ru'

  const Schema = useMemo(() => buildSchema(ru), [ru])

  const [submitted, setSubmitted] = useState<Record<string, unknown> | null>(null)

  return (
    <>
      <Box maxW="600px" mx="auto" py={8} px={4}>
        <Stack gap={6}>
          <Heading size="xl">{ru ? 'Вспомогательные компоненты' : 'Utility Components'}</Heading>
          <Text color="fg.muted">Form.InfoBlock, Form.Divider, Form.Field.Hidden</Text>

          <Form
            schema={Schema}
            initialValue={{
              firstName: '',
              lastName: '',
              email: '',
              phone: '',
              type: 'individual' as const,
              companyName: '',
              utm_source: '',
              referralCode: '',
            }}
            onSubmit={(data) => setSubmitted(data as Record<string, unknown>)}
          >
            <Form.InfoBlock variant="info" title={ru ? 'Регистрация' : 'Registration'}>
              {ru ? 'Заполните все обязательные поля.' : 'Fill all required fields to continue.'}
            </Form.InfoBlock>

            <Form.Divider label={ru ? 'Личные данные' : 'Personal Details'} />
            <HStack flexDirection={{ base: 'column', md: 'row' }} gap={4}>
              <Form.Field.String name="firstName" />
              <Form.Field.String name="lastName" />
            </HStack>

            <Form.Divider label={ru ? 'Контакты' : 'Contact'} />
            <Form.Field.String name="email" />
            <Form.Field.String name="phone" />

            <Form.Divider />

            <Form.Field.Select name="type" />

            <Form.When field="type" is="company">
              <Form.InfoBlock variant="warning">
                {ru
                  ? 'Для регистрации организации понадобятся дополнительные документы.'
                  : 'Company registration requires additional documents.'}
              </Form.InfoBlock>
              <Form.Field.String name="companyName" />
            </Form.When>

            <Form.InfoBlock variant="tip" title={ru ? 'Подсказка' : 'Tip'}>
              {ru ? 'Укажите рабочую почту для быстрой проверки.' : 'Use your corporate email for faster verification.'}
            </Form.InfoBlock>

            <Form.Field.Hidden name="utm_source" value="docs-demo" />
            <Form.Field.Hidden name="referralCode" value="DEMO2026" />

            <Form.Button.Submit>{ru ? 'Отправить' : 'Submit'}</Form.Button.Submit>
          </Form>

          {submitted && (
            <Box p={4} bg="green.subtle" borderRadius="md">
              <Heading size="sm" mb={2}>
                {ru ? 'Данные со скрытыми полями' : 'Submitted (includes hidden fields):'}
              </Heading>
              <Code whiteSpace="pre-wrap" overflowWrap="anywhere" display="block">
                {JSON.stringify(submitted, null, 2)}
              </Code>
            </Box>
          )}
        </Stack>
      </Box>
    </>
  )
}
