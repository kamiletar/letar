'use client'

import { Code, Heading, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'

import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const demoBanks = [
  { bankName: 'Demo Bank', branch: 'North', bik: '049925225', corrAccount: '30101810400000000225' },
  { bankName: 'Demo Bank', branch: 'South', bik: '049926226', corrAccount: '30101810600000000226' },
]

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
  const [verified, setVerified] = useState(false)
  const ru = locale === 'ru'
  const [result, setResult] = useState<string | null>(null)

  return (
    <Stack gap={8} p={8} maxW="3xl" mx="auto">
      <Heading size="2xl">{copy.title}</Heading>
      <Text color="fg.muted">{copy.description}</Text>

      <Stack
        gap={4}
        borderWidth="1px"
        rounded="lg"
        p={{ base: 3, md: 5 }}
        onChange={() => setVerified(false)}
        onClickCapture={() => setVerified(false)}
      >
        <Text fontSize="sm" color="fg.muted">
          {ru
            ? 'Учебный справочник. Найдите Demo Bank, выберите North и введите тестовый счёт 40817810700000000001. Используйте вымышленные данные.'
            : 'Sample directory. Find Demo Bank, choose North and enter test account 40817810700000000001. Use fictional details only.'}
        </Text>
        <Form initialValue={{ payment: {} }} onSubmit={() => setVerified(true)}>
          <Form.Document.BankDetails name="payment" recipientType="individual" banks={demoBanks} />
          <Form.Button.Submit>{ru ? 'Проверить реквизиты' : 'Check details'}</Form.Button.Submit>
        </Form>
        {verified && (
          <Text role="status">{ru ? 'Формат и контрольные суммы проверены.' : 'Format and checksums verified.'}</Text>
        )}
      </Stack>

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
