'use client'

import { PageH1 } from '@/components/page-h1'
import { Button, Code, Heading, Stack, Text } from '@chakra-ui/react'
import { Form, FormI18nProvider } from '@letar/forms'
import type { getBankDirectory } from '@letar/forms/validators/ru'
import { useState } from 'react'

import { useDemoReady } from '../use-demo-ready'

const demoBanks = [
  { bankName: 'Demo Bank', branch: 'North', bik: '049925225', corrAccount: '30101810400000000225' },
  { bankName: 'Demo Bank', branch: 'South', bik: '049926226', corrAccount: '30101810600000000226' },
]

export default function DocumentsExamplePage() {
  const ready = useDemoReady()
  const [directory, setDirectory] = useState<Awaited<ReturnType<typeof getBankDirectory>> | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  async function toggleDirectory() {
    if (directory) {
      setDirectory(null)
      return
    }
    setLoading(true)
    setFailed(false)
    try {
      const response = await fetch('/api/banks')
      if (!response.ok) { throw new Error() }
      setDirectory(await response.json())
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }
  const [verified, setVerified] = useState(false)
  const [result, setResult] = useState<string | null>(null)

  return (
    <Stack gap={8} maxW="2xl">
      <Stack gap={2}>
        <PageH1 size="xl">Russian Documents</PageH1>
        <Text color="fg.muted">
          Try a bank lookup, then explore individual document fields and their validation rules.
        </Text>
      </Stack>

      <Stack
        gap={4}
        inert={!ready}
        borderWidth="1px"
        rounded="lg"
        p={{ base: 3, md: 5 }}
        onChange={() => setVerified(false)}
        onClickCapture={() => setVerified(false)}
      >
        <Button type="button" variant="outline" loading={loading} onClick={toggleDirectory}>
          {directory ? 'Use sample data' : 'Load Bank of Russia directory'}
        </Button>
        <Text role="status" fontSize="sm" color="fg.muted">
          {failed
            ? 'Directory unavailable. Still using sample data.'
            : directory
            ? (
              <>
                Bank of Russia · {directory.date} · {directory.banks.length}{' '}
                entries. Search by name, city, BIK or correspondent account.
                {directory.stale && ' Refresh failed. Showing a cached copy.'}
              </>
            )
            : 'Sample directory. Find Demo Bank, choose North and enter test account 40817810700000000001. Use fictional details only.'}
        </Text>
        <FormI18nProvider locale="en">
          <Form initialValue={{ payment: {} }} onSubmit={() => setVerified(true)}>
            <Form.Document.BankDetails
              name="payment"
              recipientType="individual"
              banks={directory?.banks ?? demoBanks}
            />
            <Form.Button.Submit>Check details</Form.Button.Submit>
          </Form>
        </FormI18nProvider>
        {verified && <Text role="status">Format and checksums verified.</Text>}
      </Stack>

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
    </Stack>
  )
}
