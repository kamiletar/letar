'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Heading, Stack } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const validationCopy = {
  en: {
    title: 'Validation demo',
    email: 'Email',
    emailError: 'Invalid email address',
    password: 'Password',
    passwordError: 'At least 8 characters',
    confirmPassword: 'Confirm password',
    age: 'Age',
    minAgeError: 'Must be 18 or older',
    maxAgeError: 'Must be 120 or younger',
    errors: 'Please fix:',
  },
  ru: {
    title: 'Пример валидации',
    email: 'Электронная почта',
    emailError: 'Введите корректный адрес электронной почты',
    password: 'Пароль',
    passwordError: 'Нужно не менее 8 символов',
    confirmPassword: 'Подтверждение пароля',
    age: 'Возраст',
    minAgeError: 'Возраст должен быть не меньше 18 лет',
    maxAgeError: 'Возраст должен быть не больше 120 лет',
    errors: 'Исправьте ошибки',
  },
}

function makeSchema(copy: typeof validationCopy.en) {
  return z.object({
    email: z.string().email(copy.emailError).meta({ ui: { title: copy.email, placeholder: 'user@example.com' } }),
    password: z.string().min(8, copy.passwordError).meta({ ui: { title: copy.password } }),
    confirmPassword: z.string().meta({ ui: { title: copy.confirmPassword } }),
    age: z.number().min(18, copy.minAgeError).max(120, copy.maxAgeError).meta({ ui: { title: copy.age } }),
  })
}

const schemas = { en: makeSchema(validationCopy.en), ru: makeSchema(validationCopy.ru) }

function ValidationDemo() {
  const locale = useDemoLocale()
  const copy = validationCopy[locale]
  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <Form
      schema={schemas[locale]}
      initialValue={{ email: '', password: '', confirmPassword: '', age: 0 }}
      onSubmit={(data) => setSubmitted(data)}
    >
      <Stack gap={4}>
        <Heading size="sm">{copy.title}</Heading>
        <Form.Field.String name="email" />
        <Form.Field.Password name="password" />
        <Form.Field.Password name="confirmPassword" />
        <Form.Field.Number name="age" />
        <Form.Errors title={copy.errors} />
        <Form.DebugValues title={demoCopy[locale].values} showInProduction />
        <Form.Button.Submit>{demoCopy[locale].submit}</Form.Button.Submit>
        <SubmittedDataPreview data={submitted} />
      </Stack>
    </Form>
  )
}

export default function ValidationDemoPage() {
  return (
    <DemoLocaleProvider>
      <ValidationDemo />
    </DemoLocaleProvider>
  )
}
