'use client'

import { Code, Heading, Stack, Text } from '@chakra-ui/react'
import { BankDetailsDemo } from '@forms-demo/bank-details-demo'
import { Form } from '@letar/forms'
import { useState } from 'react'

import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const copyByLocale = {
  en: {
    title: 'Russian Documents Demo',
    description: 'Fields with input masks and checksum validation for Russian documents.',
    inn: 'INN',
    kpp: 'KPP',
    ogrn: 'OGRN',
    bik: 'BIK',
    snils: 'SNILS',
    passport: 'Passport',
    verify: 'Verify',
    empty: 'Enter a sample document number to see the result.',
  },
  ru: {
    title: 'Демо российских документов',
    description: 'Поля российских документов с масками ввода и проверкой контрольных сумм.',
    inn: 'ИНН',
    kpp: 'КПП',
    ogrn: 'ОГРН',
    bik: 'БИК',
    snils: 'СНИЛС',
    passport: 'Паспорт',
    verify: 'Проверить',
    empty: 'Введите тестовый номер документа, чтобы увидеть результат.',
  },
}

function DemoContent() {
  const locale = useDemoLocale()
  const copy = copyByLocale[locale]
  const [result, setResult] = useState<string | null>(null)

  return (
    <Stack gap={8} p={8} maxW="3xl" mx="auto">
      <Heading size="2xl">{copy.title}</Heading>
      <Text color="fg.muted">{copy.description}</Text>

      <BankDetailsDemo locale={locale} />

      <Form
        initialValue={{ inn: '', kpp: '', ogrn: '', bik: '', snils: '', passport: '' }}
        onSubmit={(data) => setResult(Object.values(data).some(Boolean) ? JSON.stringify(data, null, 2) : null)}
      >
        <Form.Document.INN name="inn" label={copy.inn} />
        <Form.Document.KPP name="kpp" label={copy.kpp} />
        <Form.Document.OGRN name="ogrn" label={copy.ogrn} />
        <Form.Document.BIK name="bik" label={copy.bik} />
        <Form.Document.SNILS name="snils" label={copy.snils} />
        <Form.Document.Passport name="passport" label={copy.passport} />
        <Form.Button.Submit>{copy.verify}</Form.Button.Submit>
      </Form>

      {!result && <Text color="fg.muted">{copy.empty}</Text>}
      {result && (
        <Code whiteSpace="pre" p={4}>
          {result}
        </Code>
      )}
    </Stack>
  )
}

export default function DocumentsDemoPage() {
  return (
    <DemoLocaleProvider>
      <DemoContent />
    </DemoLocaleProvider>
  )
}
