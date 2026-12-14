'use client'

import { Button, Field, HStack, Stack, Text, Textarea } from '@chakra-ui/react'
import { useStore } from '@tanstack/react-form'
import { useId, useState } from 'react'
import { useDeclarativeForm } from '../src/lib/declarative'
import {
  type AutofillFieldSnapshot,
  type AutofillRequest,
  beginAutofillRequest,
  planAutofill,
  prepareAutofillChanges,
} from '../src/lib/declarative/autofill-plan'
import type { BankDetailsValue } from '../src/lib/declarative/form-fields/document/bank-details'
import {
  getBankDetailsCandidateStatus,
  parseBankDetails,
} from '../src/lib/declarative/form-fields/document/parse-bank-details'

const labels = {
  recipientName: ['Получатель', 'Recipient'],
  inn: ['ИНН', 'INN'],
  kpp: ['КПП', 'KPP'],
  bik: ['БИК', 'BIK'],
  account: ['Расчётный счёт', 'Recipient account'],
  corrAccount: ['Корреспондентский счёт', 'Correspondent account'],
} as const

type Key = keyof typeof labels
type PastedDetails = ReturnType<typeof parseBankDetails>
type FormDetails = { payment: Partial<BankDetailsValue>; kpp: string }

const keys = Object.keys(labels) as Key[]
const source = 'bank-details-paste'

function pathFor(key: Key) {
  return key === 'kpp' ? 'details.kpp' : `details.payment.${key}`
}

const allowedPaths = new Set(keys.map(pathFor))
const bikPath = pathFor('bik')

function snapshot(details: FormDetails, edits: Record<string, number>) {
  return new Map<string, AutofillFieldSnapshot>(keys.map((key) => {
    const path = pathFor(key)
    const value = key === 'kpp' ? details.kpp : details.payment[key]
    const revision = edits[path] ?? 0
    return [path, { value, revision, touched: revision > 0 }]
  }))
}

export function BankDetailsPaste({ locale, edits }: { locale: 'ru' | 'en'; edits: Record<string, number> }) {
  const { form } = useDeclarativeForm()
  const id = useId()
  const details = useStore(form.store, () => form.getFieldValue('details') as FormDetails)
  const [input, setInput] = useState<string>()
  const [applied, setApplied] = useState(false)
  const [review, setReview] = useState<{ request: AutofillRequest; suggestions: PastedDetails }>()
  const [choices, setChoices] = useState(new Map<string, string | false>())
  const t = (ru: string, en: string) => locale === 'ru' ? ru : en
  const fieldLabel = (key: Key) => labels[key][locale === 'ru' ? 0 : 1]
  const current = snapshot(details, edits)
  const pastedBiks =
    review?.suggestions.bik?.values.filter((value) =>
      getBankDetailsCandidateStatus('bik', value, undefined) === 'valid'
    ) ?? []
  const currentBik = current.get(bikPath)
  const savedBik = review?.request.baseline.get(bikPath)
  const bikChoice = choices.get(bikPath)
  const bikConflict = review?.suggestions.bik?.status === 'conflict'
  const bikEdited = currentBik?.revision !== savedBik?.revision || currentBik?.value !== savedBik?.value
  const proposedBik = typeof bikChoice === 'string' && !bikEdited
    ? bikChoice
    : bikChoice === undefined && !bikConflict && !bikEdited && !currentBik?.value && !currentBik?.touched
    ? pastedBiks[0]
    : undefined
  const effectiveBik = proposedBik
    ?? (typeof currentBik?.value === 'string'
        && getBankDetailsCandidateStatus('bik', currentBik.value, undefined) === 'valid'
      ? currentBik.value
      : undefined)

  const candidates = keys.flatMap((key) =>
    (review?.suggestions[key]?.values ?? [])
      .filter((value) => {
        if (key === 'inn' && value.length !== 12) { return false }
        if (key === 'account' || key === 'corrAccount') {
          if (bikConflict && !proposedBik) { return false }
        }
        return getBankDetailsCandidateStatus(key, value, effectiveBik) === 'valid'
      })
      .map((value) => ({ path: pathFor(key), value }))
  )
  const plan = review && planAutofill(
    review.request,
    {
      source,
      version: review.request.version,
      candidates,
    },
    allowedPaths,
    current,
  )
  const selected = new Map(
    plan?.proposals.flatMap((proposal) => {
      if (proposal.status === 'field-changed') { return [] }
      const choice = choices.get(proposal.path)
      return choice === proposal.proposedValue || (choice === undefined && proposal.selected)
        ? [[proposal.path, proposal.proposedValue] as const]
        : []
    }),
  )
  const changes = review && plan ? prepareAutofillChanges(review.request, plan, current, selected).changes : []

  function close() {
    setInput(undefined)
    setReview(undefined)
    setChoices(new Map())
  }

  function begin() {
    const request = beginAutofillRequest(0, source, snapshot(form.getFieldValue('details') as FormDetails, edits))
    setReview({ request, suggestions: parseBankDetails(input ?? '') })
    setInput(undefined)
  }

  function apply() {
    if (!review || !plan) { return }
    const latest = form.getFieldValue('details') as FormDetails
    const updates = prepareAutofillChanges(review.request, plan, snapshot(latest, edits), selected).changes
    const next = { ...latest, payment: { ...latest.payment } }
    const finalBik = updates.find(({ path }) => path === bikPath)?.nextValue ?? latest.payment.bik
    let wrote = false
    for (const key of keys) {
      const change = updates.find(({ path }) => path === pathFor(key))
      if (typeof change?.nextValue !== 'string') { continue }
      if (key === 'kpp') {
        next.kpp = change.nextValue
        wrote = true
      } else if (getBankDetailsCandidateStatus(key, change.nextValue, String(finalBik ?? '')) === 'valid') {
        next.payment[key] = change.nextValue
        wrote = true
      }
    }
    if (wrote) {
      form.setFieldValue('details', next)
      setApplied(true)
    }
    close()
  }

  if (input !== undefined) {
    return (
      <Stack>
        <Field.Root>
          <Field.Label>{t('Текст реквизитов', 'Pasted bank details')}</Field.Label>
          <Textarea value={input} onChange={(event) => setInput(event.target.value)} />
        </Field.Root>
        <HStack wrap="wrap">
          <Button type="button" disabled={!input.trim()} onClick={begin}>
            {t('Разобрать реквизиты', 'Parse details')}
          </Button>
          <Button type="button" variant="outline" onClick={close}>{t('Отменить вставку', 'Cancel paste')}</Button>
        </HStack>
      </Stack>
    )
  }
  if (!review) {
    return (
      <Stack>
        <Button
          type="button"
          variant="outline"
          alignSelf="start"
          onClick={() => {
            setApplied(false)
            setInput('')
          }}
        >
          {t('Вставить реквизиты', 'Paste bank details')}
        </Button>
        {applied && <Text role="status">{t('Выбранные реквизиты применены.', 'Selected bank details applied.')}</Text>}
      </Stack>
    )
  }

  return (
    <Stack role="region" aria-label={t('Сравнение реквизитов', 'Review bank details')} gap={3}>
      {bikConflict && (
        <fieldset disabled={bikEdited}>
          <legend>{t('Выберите БИК, чтобы проверить счета.', 'Choose a BIK to check the accounts.')}</legend>
          {pastedBiks.map((value) => (
            <HStack as="label" key={value}>
              <input
                type="radio"
                name={`${id}-bik`}
                checked={bikChoice === value}
                onChange={() => setChoices((previous) => new Map(previous).set(bikPath, value))}
              />
              <Text>{value}</Text>
            </HStack>
          ))}
        </fieldset>
      )}
      {!plan?.proposals.length && (
        <Text role="status">{t('Нет подходящих предложений.', 'No applicable suggestions.')}</Text>
      )}
      {keys.map((key) => {
        if (key === 'bik' && bikConflict) { return null }
        const path = pathFor(key)
        const proposals = plan?.proposals.filter((proposal) => proposal.path === path) ?? []
        if (!proposals.length) { return null }
        const radio = proposals.length > 1
        return (
          <fieldset key={path}>
            <legend>{fieldLabel(key)}</legend>
            {proposals.map(({ proposedValue, currentValue, status }) => (
              <Stack key={String(proposedValue)} pl={2}>
                <Text fontSize="sm">{t('Сейчас', 'Current')}: {currentValue || '—'}</Text>
                <HStack as="label">
                  <input
                    type={radio ? 'radio' : 'checkbox'}
                    name={`${id}-${key}`}
                    checked={selected.get(path) === proposedValue}
                    disabled={status === 'field-changed'}
                    onChange={(event) => {
                      const choice = event.target.checked ? String(proposedValue) : false
                      setChoices((previous) => new Map(previous).set(path, choice))
                    }}
                  />
                  <Text overflowWrap="anywhere">{proposedValue}</Text>
                </HStack>
                {status === 'field-changed' && <Text>{t('Изменено во время просмотра', 'Edited during review')}</Text>}
              </Stack>
            ))}
          </fieldset>
        )
      })}
      {(['account', 'corrAccount'] as const).map((key) =>
        review.suggestions[key] && !candidates.some((candidate) => candidate.path === pathFor(key))
          ? (
            <Text key={key} fontSize="sm">
              {fieldLabel(key)}. {t('Не удалось проверить по БИК.', 'Unable to validate against the BIK.')}
            </Text>
          )
          : null
      )}
      <HStack wrap="wrap">
        <Button type="button" disabled={!changes.length} onClick={apply}>
          {t('Применить выбранное', 'Apply selected')}
        </Button>
        <Button type="button" variant="outline" onClick={close}>{t('Отменить вставку', 'Cancel paste')}</Button>
      </HStack>
    </Stack>
  )
}
