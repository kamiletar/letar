'use client'

import { Box, Button, Heading, HStack, Stack, Text } from '@chakra-ui/react'
import {
  type AddressProvider,
  type AddressValue,
  type BankDetailsProps,
  Form,
  ProviderAutofillReview,
  type ProviderAutofillReviewProps,
  useDeclarativeForm,
} from '@letar/forms'
import { type ChangeEvent, useCallback, useMemo, useState } from 'react'
import { z } from 'zod/v4'
import { DemoPageLayout } from '../_components'

const bankFields = [
  { key: 'bankName', label: 'Название банка' },
  { key: 'corrAccount', label: 'Учебный корсчёт' },
] as const
const addressFields = [
  { key: 'city', label: 'Город' },
  { key: 'postalCode', label: 'Индекс' },
] as const
const bankSchema = z.object({ bankName: z.string().min(2), corrAccount: z.string().regex(/^DEMO-CORR-[AB]$/) })
const addressSchema = z.object({ city: z.string().min(2), postalCode: z.string().regex(/^\d{6}$/) })

type Details = Record<(typeof bankFields | typeof addressFields)[number]['key'], string>
type FormValue = { address?: AddressValue; details: Details }
type Kind = 'bank' | 'address'

const initialValue: FormValue = { details: { bankName: '', corrAccount: '', city: '', postalCode: '' } }
const bankFixture = {
  'DEMO-A': { bankName: 'Учебный банк А', corrAccount: 'DEMO-CORR-A' },
  'DEMO-B': { bankName: 'Учебный банк Б', corrAccount: 'DEMO-CORR-B' },
}
const addressFixture = {
  value: 'Учебная улица, 9',
  label: 'Учебная улица, 9',
  data: { id: 'DEMO-ADDRESS', city: 'Учебногорск', postalCode: '000000' },
}

function fixtureDelay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const finish = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', finish)
      resolve()
    }
    const timer = setTimeout(finish, ms)
    if (signal.aborted) {
      finish()
    } else {
      signal.addEventListener('abort', finish, { once: true })
    }
  })
}

function ProviderFields({ kind, enabled, countProvider }: { kind: Kind; enabled: boolean; countProvider: () => void }) {
  const { form } = useDeclarativeForm()
  const [bankCode, setBankCode] = useState<keyof typeof bankFixture>('DEMO-A')
  const [edits, setEdits] = useState<Partial<Record<keyof Details, number>>>({})
  const [checks, setChecks] = useState(0)
  const [validation, setValidation] = useState<boolean>()
  const definitions = kind === 'bank' ? bankFields : addressFields
  const addressProvider = useMemo<AddressProvider>(() => ({
    getSuggestions(query) {
      countProvider()
      return Promise.resolve(addressFixture.value.toLowerCase().includes(query.toLowerCase()) ? [addressFixture] : [])
    },
  }), [countProvider])

  const resolveBank: NonNullable<BankDetailsProps['resolveBank']> = async (code, signal) => {
    countProvider()
    await fixtureDelay(code === 'DEMO-A' ? 800 : 80, signal)
    return bankFixture[code as keyof typeof bankFixture] ?? null
  }

  const onWrite: ProviderAutofillReviewProps['onWrite'] = (changes) => {
    const next = { ...(form.getFieldValue('details') as Details) }
    for (const { key } of definitions) {
      const update = changes.find(({ path }) => path === `details.${key}`)
      if (update) {
        next[key] = typeof update.value === 'string' ? update.value : ''
      }
    }
    form.setFieldValue('details', next)
    setChecks((value) => value + 1)
    setValidation((kind === 'bank' ? bankSchema : addressSchema).safeParse(next).success)
  }

  function recordEdit(event: ChangeEvent<HTMLElement>) {
    const input = event.target
    const matched = input instanceof HTMLInputElement
      && definitions.find(({ key }) => input.dataset.fieldName === `details.${key}`)
    if (matched) {
      setEdits((before) => ({ ...before, [matched.key]: (before[matched.key] ?? 0) + 1 }))
    }
  }

  function sourceFor(address: AddressValue | undefined): ProviderAutofillReviewProps['source'] {
    if (!enabled) {
      return undefined
    }
    if (kind === 'bank') {
      return {
        id: bankCode,
        async load(signal) {
          const result = await resolveBank(bankCode, signal)
          return result
            ? [
              { path: 'details.bankName', value: result.bankName },
              { path: 'details.corrAccount', value: result.corrAccount },
            ]
            : []
        },
      }
    }
    const data = address?.data
    return data?.id === addressFixture.data.id
      ? {
        id: addressFixture.data.id,
        async load(signal) {
          countProvider()
          await fixtureDelay(80, signal)
          return [
            { path: 'details.city', value: data.city },
            { path: 'details.postalCode', value: data.postalCode },
          ]
        },
      }
      : undefined
  }

  return (
    <Stack gap={4}>
      {kind === 'bank'
        ? (
          <HStack flexWrap="wrap">
            <Button type="button" aria-pressed={bankCode === 'DEMO-A'} onClick={() => setBankCode('DEMO-A')}>
              Источник А
            </Button>
            <Button type="button" aria-pressed={bankCode === 'DEMO-B'} onClick={() => setBankCode('DEMO-B')}>
              Источник Б
            </Button>
          </HStack>
        )
        : <Form.Field.Address name="address" label="Адрес" provider={enabled ? addressProvider : undefined} />}
      <Stack gap={3} onChangeCapture={recordEdit}>
        {definitions.map(({ key, label }) => <Form.Field.String key={key} name={`details.${key}`} label={label} />)}
      </Stack>
      <Form.Subscribe>
        {(values) => {
          const { address, details } = values as FormValue
          return (
            <ProviderAutofillReview
              source={sourceFor(address)}
              fields={definitions.map(({ key, label }) => ({
                path: `details.${key}`,
                label,
                value: details[key],
                edited: Boolean(edits[key]),
                editRevision: edits[key] ?? 0,
              }))}
              onWrite={onWrite}
            />
          )
        }}
      </Form.Subscribe>
      <Text>Проверок группы: {checks}</Text>
      {validation !== undefined && <Text>{validation ? 'Группа проверена' : 'Проверьте значения группы'}</Text>}
    </Stack>
  )
}

export default function ProviderAutofillDemo() {
  const [enabled, setEnabled] = useState(true)
  const [providerCalls, setProviderCalls] = useState(0)
  const [formKey, setFormKey] = useState(0)
  const countProvider = useCallback(() => setProviderCalls((count) => count + 1), [])

  return (
    <DemoPageLayout title="Автозаполнение с подтверждением">
      <HStack flexWrap="wrap" gap={3}>
        <Button type="button" onClick={() => setEnabled((value) => !value)}>
          {enabled ? 'Отключить провайдеры' : 'Включить провайдеры'}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setProviderCalls(0)
            setFormKey((key) => key + 1)
          }}
        >
          Сбросить пример
        </Button>
      </HStack>
      <Text>Вызовов провайдера: {providerCalls}</Text>
      {(['bank', 'address'] as const).map((kind) => (
        <Box asChild key={kind} borderWidth="1px" rounded="md" p={4}>
          <section aria-labelledby={`provider-${kind}`}>
            <Heading id={`provider-${kind}`} size="md" mb={3}>
              {kind === 'bank' ? 'Провайдер банка' : 'Провайдер адреса'}
            </Heading>
            <Form key={formKey} initialValue={initialValue} onSubmit={() => {}}>
              <ProviderFields kind={kind} enabled={enabled} countProvider={countProvider} />
            </Form>
          </section>
        </Box>
      ))}
    </DemoPageLayout>
  )
}
