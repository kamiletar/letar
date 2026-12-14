'use client'

import { PageH1 } from '@/components/page-h1'
import { Code, Heading, Stack, Text } from '@chakra-ui/react'
import { BankDetailsDemo } from '@forms-demo/bank-details-demo'
import { Form, FormI18nProvider } from '@letar/forms'
import { useState } from 'react'

import { useDemoReady } from '../use-demo-ready'
import { BankDetailsPasteExample } from './bank-details-paste-example'
import { PlateNumberExample } from './plate-number-example'

export default function DocumentsExamplePage() {
  const ready = useDemoReady()
  const [result, setResult] = useState<string | null>(null)

  return (
    <Stack gap={8} maxW="2xl">
      <Stack gap={2}>
        <PageH1 size="xl">Russian Documents</PageH1>
        <Text color="fg.muted">
          Try a bank lookup, then explore individual document fields and their validation rules.
        </Text>
      </Stack>

      <FormI18nProvider locale="en">
        <BankDetailsDemo locale="en" ready={ready} />
      </FormI18nProvider>

      <Form
        initialValue={{
          inn: '',
          kpp: '',
          ogrn: '',
          bik: '',
          account: '',
          corrAccount: '',
          snils: '',
          passport: '',
          foreignPassport: '',
          departmentCode: '',
          birthCertificate: '',
        }}
        onSubmit={(data) => setResult(JSON.stringify(data, null, 2))}
      >
        <Heading size="md">Company Details</Heading>
        <Form.Document.INN name="inn" label="INN" required />
        <Form.Document.KPP name="kpp" label="KPP" />
        <Form.Document.OGRN name="ogrn" label="OGRN" />

        <Heading size="md" mt={4}>
          Bank Details
        </Heading>
        <Form.Document.BIK name="bik" label="BIK" />
        <Form.Document.BankAccount name="account" label="Bank Account" />
        <Form.Document.CorrAccount name="corrAccount" label="Correspondent Account" />

        <Heading size="md" mt={4}>
          Personal
        </Heading>
        <Form.Document.SNILS name="snils" label="SNILS" />
        <Form.Document.Passport name="passport" label="Passport" />
        <Form.Document.ForeignPassport name="foreignPassport" label="Foreign Passport" />
        <Form.Document.DepartmentCode name="departmentCode" label="Department Code" />
        <Form.Document.BirthCertificate name="birthCertificate" label="Birth Certificate" />

        <Form.Button.Submit>Register Company</Form.Button.Submit>
      </Form>

      {result && (
        <Code whiteSpace="pre" p={4}>
          {result}
        </Code>
      )}

      <PlateNumberExample ready={ready} />
      <BankDetailsPasteExample ready={ready} />
    </Stack>
  )
}
