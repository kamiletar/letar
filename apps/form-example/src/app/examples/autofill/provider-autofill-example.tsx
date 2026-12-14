'use client'

import { ArticleLink } from '@/components/article-link'
import { Box, Button, Code, Heading, HStack, Stack, Text } from '@chakra-ui/react'
import {
  type AddressProvider,
  type AddressValue,
  Form,
  ProviderAutofillReview,
  type ProviderAutofillReviewProps,
  useDeclarativeForm,
} from '@letar/forms'
import { type ChangeEvent, useState } from 'react'
import { z } from 'zod/v4'
import { useDemoReady } from '../use-demo-ready'

const bankFields = [
  { key: 'bankName', label: 'Bank name' },
  { key: 'account', label: 'Correspondent account' },
] as const
const addressFields = [
  { key: 'city', label: 'City' },
  { key: 'postalCode', label: 'Postal code' },
] as const

const bankSchema = z.object({ bankName: z.string().min(2), account: z.string().regex(/^DEMO-CORR-[AB]$/) })
const addressSchema = z.object({ city: z.string().min(2), postalCode: z.string().regex(/^\d{6}$/) })
const banks = {
  A: { bankName: 'Training Bank A', account: 'DEMO-CORR-A' },
  B: { bankName: 'Training Bank B', account: 'DEMO-CORR-B' },
}
const addressFixture = {
  value: 'Training Street, 9',
  label: 'Training Street, 9',
  data: { id: 'training-address', city: 'Training City', postalCode: '000000' },
}
const addresses: AddressProvider = {
  getSuggestions(query) {
    return Promise.resolve(addressFixture.value.toLowerCase().includes(query.toLowerCase()) ? [addressFixture] : [])
  },
}

type Kind = 'bank' | 'address'
type Details = Record<(typeof bankFields | typeof addressFields)[number]['key'], string>
type ExampleValues = { address?: AddressValue; details: Details }

const initialValues: ExampleValues = { details: { bankName: '', account: '', city: '', postalCode: '' } }

function ExampleFields({ kind }: { kind: Kind }) {
  const { form } = useDeclarativeForm()
  const [bank, setBank] = useState<keyof typeof banks>('A')
  const [returned, setReturned] = useState(0)
  const [edits, setEdits] = useState<Partial<Record<keyof Details, number>>>({})
  const [checks, setChecks] = useState(0)
  const [valid, setValid] = useState<boolean>()
  const definitions = kind === 'bank' ? bankFields : addressFields

  function sourceFor(address: AddressValue | undefined): ProviderAutofillReviewProps['source'] {
    if (kind === 'bank') {
      return {
        id: bank,
        async load() {
          // Учебный ответ А возвращается даже после отмены, чтобы показать защиту от опоздания.
          await new Promise((resolve) => setTimeout(resolve, bank === 'A' ? 1800 : 50))
          setReturned((value) => value + 1)
          return [
            { path: 'details.bankName', value: banks[bank].bankName },
            { path: 'details.account', value: banks[bank].account },
          ]
        },
      }
    }

    const data = address?.data
    return data?.id === addressFixture.data.id
      ? {
        id: addressFixture.data.id,
        load: () => [
          { path: 'details.city', value: data.city },
          { path: 'details.postalCode', value: data.postalCode },
        ],
      }
      : undefined
  }

  function recordEdit(event: ChangeEvent<HTMLElement>) {
    const input = event.target
    const field = input instanceof HTMLInputElement
      && definitions.find(({ key }) => input.dataset.fieldName === `details.${key}`)
    if (field) {
      setEdits((before) => ({ ...before, [field.key]: (before[field.key] ?? 0) + 1 }))
    }
  }

  const onWrite: ProviderAutofillReviewProps['onWrite'] = (changes) => {
    const next = { ...(form.getFieldValue('details') as Details) }
    for (const { key } of definitions) {
      const change = changes.find(({ path }) => path === `details.${key}`)
      if (change) {
        next[key] = typeof change.value === 'string' ? change.value : ''
      }
    }
    form.setFieldValue('details', next)
    setChecks((value) => value + 1)
    setValid((kind === 'bank' ? bankSchema : addressSchema).safeParse(next).success)
  }

  return (
    <Stack gap={4}>
      {kind === 'bank'
        ? (
          <HStack gap={2} flexWrap="wrap">
            {(['A', 'B'] as const).map((id) => (
              <Button
                key={id}
                type="button"
                aria-pressed={bank === id}
                onClick={() => setBank(id)}
              >
                Bank {id}
              </Button>
            ))}
          </HStack>
        )
        : <Form.Field.Address name="address" label="Street address" provider={addresses} />}
      <Stack gap={3} onChangeCapture={recordEdit}>
        {definitions.map(({ key, label }) => <Form.Field.String key={key} name={`details.${key}`} label={label} />)}
      </Stack>
      <Form.Subscribe>
        {(values) => {
          const { address, details } = values as ExampleValues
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
      {kind === 'bank' && <Text>Returned bank replies: {returned}</Text>}
      <Text>Group checks: {checks}</Text>
      {valid !== undefined && (
        <Text role="status">
          {valid ? (kind === 'bank' ? 'Bank group validated' : 'Address group validated') : 'Fill the remaining fields'}
        </Text>
      )}
    </Stack>
  )
}

export function ProviderAutofillExample() {
  const ready = useDemoReady()
  const [run, setRun] = useState(0)

  return (
    <Stack
      asChild
      gap={5}
      scrollMarginTop={20}
      css={{
        '& input[type=checkbox]': { scrollMarginBlock: '72px' },
        '& input[type=checkbox]:focus-visible': {
          outline: '2px solid',
          outlineColor: 'blue.focusRing',
          outlineOffset: '2px',
        },
      }}
    >
      <section id="roadmap-confirm-autofill" aria-labelledby="confirm-provider-autofill-title" inert={!ready}>
        <Heading id="confirm-provider-autofill-title" size="md">Confirm provider autofill</Heading>
        <Text color="fg.muted">
          Type a bank name, review Bank A, then switch to Bank B during the wait. Apply the selected account and undo
          it. For the address, type Training and select Training Street, 9 before reviewing the city and postal code.
        </Text>
        {(['bank', 'address'] as const).map((kind) => (
          <Box asChild key={kind} borderWidth="1px" rounded="md" p={4}>
            <section aria-labelledby={`confirm-autofill-${kind}`}>
              <Heading id={`confirm-autofill-${kind}`} size="sm" mb={3}>
                {kind === 'bank' ? 'Bank provider' : 'Address provider'}
              </Heading>
              <Form key={run} initialValue={initialValues} onSubmit={() => {}}>
                <ExampleFields kind={kind} />
              </Form>
            </section>
          </Box>
        ))}
        <Box>
          <Button type="button" variant="outline" onClick={() => setRun((value) => value + 1)}>Restart example</Button>
        </Box>
        <ArticleLink guidePath="guides/field-watchers#confirm-provider-autofill" label="Field watchers guide" />
        <details>
          <summary>Source pattern</summary>
          <Code display="block" whiteSpace="pre-wrap" overflowWrap="anywhere" p={3}>
            {`<ProviderAutofillReview
  source={sourceFor(address)}
  fields={definitions.map(({ key, label }) => ({
    path: \`details.\${key}\`,
    label,
    value: details[key],
    edited: Boolean(edits[key]),
    editRevision: edits[key] ?? 0,
  }))}
  onWrite={onWrite}
/>`}
          </Code>
        </details>
      </section>
    </Stack>
  )
}
