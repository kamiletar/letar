'use client'

import { Button, Field, Input, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { resolveStaticFormText } from '@letar/forms-core/i18n'
import { validateBankAccountWithBik, validateBik, validateInn10, validateInn12 } from '@letar/forms-core/validators/ru'
import { useFormI18n } from '@letar/forms-react'
import { type AnyFieldApi, useStore } from '@tanstack/react-form'
import { useEffect, useRef, useState } from 'react'
import { useFormStoreSubscribe } from '../../../utils/use-form-store-subscribe'
import { useResolvedFieldProps } from '../base/use-resolved-field-props'

export interface BankLookupResult {
  bankName: string
  corrAccount: string
}

export interface BankDetailsValue extends BankLookupResult {
  recipientName: string
  inn?: string
  bik: string
  account: string
}

export interface BankDirectoryEntry extends BankLookupResult {
  bik: string
  branch?: string
}

export interface BankDetailsProps {
  name: string
  recipientType: 'individual' | 'entrepreneur' | 'company'
  banks?: readonly BankDirectoryEntry[]
  resolveBank?: (bik: string, signal: AbortSignal) => BankLookupResult | null | Promise<BankLookupResult | null>
  disabled?: boolean
}

const copy = {
  legend: ['Платёжные реквизиты', 'Payment details'],
  individual: ['ФИО получателя', 'Recipient’s full name'],
  entrepreneur: ['ФИО предпринимателя', 'Entrepreneur’s full name'],
  company: ['Название организации', 'Company name'],
  inn: ['ИНН', 'INN'],
  optional: ['ИНН (необязательно)', 'INN (optional)'],
  bik: ['БИК банка', 'Bank BIK'],
  account: ['Счёт получателя', 'Recipient account'],
  bankName: ['Название банка', 'Bank name'],
  corrAccount: ['Корреспондентский счёт', 'Correspondent account'],
  missing: ['Заполните поле', 'Required'],
  invalidInn: ['Проверьте ИНН и тип получателя', 'Check the INN and recipient type'],
  invalidBik: ['Введите 9 цифр БИК, начиная с 04', 'Enter a 9-digit BIK starting with 04'],
  invalidAccount: ['Проверьте номер счёта и БИК', 'Check the account number and BIK'],
  search: ['Поиск банка или филиала', 'Find a bank or branch'],
  hint: ['Название, филиал, БИК или корсчёт', 'Name, branch, BIK or correspondent account'],
  noMatches: ['Совпадений нет. Введите реквизиты вручную.', 'No matches. Enter details manually.'],
  choose: ['Выберите банк или филиал', 'Choose a bank or branch'],
  pending: ['Ищем банк…', 'Looking up bank…'],
  manual: ['Укажите название банка и корсчёт вручную.', 'Enter the bank name and correspondent account manually.'],
  found: ['Реквизиты банка заполнены. Проверьте их.', 'Bank details filled in. Please review them.'],
} as const

const keys = ['recipientName', 'inn', 'bik', 'account', 'bankName', 'corrAccount'] as const
type Key = typeof keys[number]
const lengths: Partial<Record<Key, number>> = { bik: 9, account: 20, corrAccount: 20, inn: 12 }

export function BankDetails({ name, recipientType, resolveBank, banks, disabled }: BankDetailsProps) {
  const { form, fullPath, ...resolved } = useResolvedFieldProps(name, { disabled })
  const i18n = useFormI18n()
  const t = (key: keyof typeof copy) =>
    resolveStaticFormText(
      i18n,
      'bankDetails.' + key,
      (locale) => copy[key][!i18n || locale.split('-')[0] === 'ru' ? 0 : 1],
    )
  const path = (key: Key) => fullPath + '.' + key
  const bik = useStore(form.store, () => String(form.getFieldValue(path('bik')) ?? ''))
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()
  const words = term.split(/\s+/)
  const matches = term && banks
    ? banks.flatMap((entry) => {
      const title = entry.bankName.toLowerCase()
      const parts = [title, entry.branch?.toLowerCase(), entry.bik, entry.corrAccount]
      if (!words.every((word) => parts.some((part) => part?.includes(word)))) { return [] }
      const rank = title === term || entry.bik === term || entry.corrAccount === term
        ? 0
        : title.startsWith(term)
        ? 1
        : 2
      return [{ entry, rank }]
    }).sort((a, b) => a.rank - b.rank).slice(0, 8).map((match) => match.entry)
    : []
  const active = useRef<AbortController | null>(null)
  const [status, setStatus] = useState<'pending' | 'found' | 'manual' | null>(null)
  const company = recipientType === 'company'
  const isDisabled = resolved.disabled || resolved.readOnly
  const optionalInn = recipientType === 'individual'

  // Сброс формы отменяет и запрос, который мог вернуть тот же БИК.
  const pristine = useRef(form.state.isPristine)
  useFormStoreSubscribe(form, () => {
    const wasPristine = pristine.current
    pristine.current = form.state.isPristine
    if (!wasPristine && pristine.current) {
      active.current?.abort()
      setStatus(null)
      setQuery('')
    }
  }, [form])

  useEffect(() => {
    return () => {
      active.current?.abort()
    }
  }, [fullPath, isDisabled])

  function choose(entry: BankDirectoryEntry) {
    active.current?.abort()
    if (
      !/^04[0-9]{7}$/.test(entry.bik) || !entry.bankName.trim()
      || !/^301[0-9]{17}$/.test(entry.corrAccount)
      || !validateBankAccountWithBik(entry.corrAccount, entry.bik, true)
    ) {
      setStatus('manual')
      setQuery('')
      return
    }
    form.setFieldValue(path('bik'), entry.bik)
    form.setFieldValue(path('bankName'), entry.bankName)
    form.setFieldValue(path('corrAccount'), entry.corrAccount)
    setQuery('')
    setStatus('found')
  }

  // Запрос начинается только при вводе БИК. Загрузка сохранённых реквизитов не меняет форму.
  async function lookup(value: string) {
    active.current?.abort()
    setStatus(null)
    setQuery('')
    for (const key of ['bankName', 'corrAccount'] as const) {
      if (status === 'found' && form.getFieldValue(path(key))) { form.setFieldValue(path(key), '') }
    }
    if (!validateBik(value)) { return }
    // Не затираем вручную заполненные данные при вводе БИК последним.
    if (form.getFieldValue(path('bankName')) || form.getFieldValue(path('corrAccount'))) {
      setStatus('manual')
      return
    }
    const exact = banks?.filter((entry) => entry.bik === value)
    if (exact?.length === 1) {
      choose(exact[0])
      return
    }
    if (exact && exact.length > 1) {
      setQuery(value)
      return
    }
    if (!resolveBank) {
      if (banks) { setStatus('manual') }
      return
    }
    const controller = new AbortController()
    active.current = controller
    setStatus('pending')
    const current = () => !controller.signal.aborted && form.getFieldValue(path('bik')) === value
    try {
      const result = await resolveBank(value, controller.signal)
      if (!current()) { return }
      if (
        !result?.bankName.trim() || !/^301[0-9]{17}$/.test(result.corrAccount)
        || !validateBankAccountWithBik(result.corrAccount, value, true)
      ) {
        setStatus('manual')
        return
      }
      form.setFieldValue(path('bankName'), result.bankName.trim())
      form.setFieldValue(path('corrAccount'), result.corrAccount)
      setStatus('found')
    } catch {
      if (current()) { setStatus('manual') }
    }
  }

  function validate(key: Key, value: string) {
    if (!value.trim()) { return key === 'inn' && optionalInn ? undefined : t('missing') }
    if (
      key === 'inn' && !(company
        ? /^[0-9]{10}$/.test(value) && validateInn10(value)
        : /^[0-9]{12}$/.test(value) && validateInn12(value))
    ) { return t('invalidInn') }
    if (key === 'bik' && !/^04[0-9]{7}$/.test(value)) { return t('invalidBik') }
    if (key === 'account' || key === 'corrAccount') {
      const code = String(form.getFieldValue(path('bik')) ?? '')
      const corr = key === 'corrAccount'
      if (
        !/^[0-9]{20}$/.test(value) || (corr && !value.startsWith('301'))
        || (validateBik(code) && !validateBankAccountWithBik(value, code, corr))
      ) { return t('invalidAccount') }
    }
    return undefined
  }

  return (
    <fieldset disabled={isDisabled} style={{ minWidth: 0 }}>
      <legend style={{ fontWeight: 600, fontSize: '1.125rem' }}>{t('legend')}</legend>
      {banks && (
        <Stack mt={3} gap={2}>
          <Field.Root>
            <Field.Label>{t('search')}</Field.Label>
            <Input
              type="search"
              autoComplete="off"
              placeholder={t('hint')}
              value={query}
              onKeyDown={(event) => {
                if (event.key === 'Escape') { setQuery('') }
                if (event.key === 'Enter') { event.preventDefault() }
              }}
              onChange={(event) => setQuery(event.target.value)}
            />
          </Field.Root>
          {term && <Text role="status" fontSize="sm">{t(matches.length ? 'choose' : 'noMatches')}</Text>}
          {matches.map((entry) => (
            <Button
              type="button"
              key={entry.bik + entry.corrAccount + entry.branch}
              variant="outline"
              whiteSpace="normal"
              height="auto"
              overflowWrap="anywhere"
              textAlign="start"
              justifyContent="start"
              py={2}
              onClick={() => choose(entry)}
            >
              {[entry.bankName, entry.branch, entry.bik, entry.corrAccount].filter(Boolean).join(' · ')}
            </Button>
          ))}
        </Stack>
      )}
      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} mt={3}>
        {keys.map((key) => {
          const label = t(key === 'recipientName' ? recipientType : key === 'inn' && optionalInn ? 'optional' : key)
          const limit = key === 'inn' && company ? 10 : lengths[key]
          return (
            <form.Field
              key={key}
              name={path(key)}
              validators={{
                onChangeListenTo: key === 'account' || key === 'corrAccount' ? [path('bik')] : [],
                onChange: ({ value }: { value: unknown }) => validate(key, String(value ?? '')),
              }}
            >
              {(field: AnyFieldApi) => {
                const error = field.state.meta.errors[0]
                return (
                  <Field.Root invalid={!!error} disabled={isDisabled}>
                    <Field.Label>{label}</Field.Label>
                    <Input
                      name={path(key)}
                      inputMode={limit ? 'numeric' : 'text'}
                      aria-required={!(key === 'inn' && optionalInn)}
                      value={String(field.state.value ?? '')}
                      onBlur={field.handleBlur}
                      onChange={(event) => {
                        const raw = event.target.value
                        const value = limit ? raw.replace(/\s/g, '') : raw
                        if (limit && (/\D/.test(value) || value.length > limit)) { return }
                        if (value === field.state.value) { return }
                        field.handleChange(value)
                        if (key === 'bik') { void lookup(value) }
                        if (key === 'bankName' || key === 'corrAccount') {
                          active.current?.abort()
                          setStatus(null)
                        }
                      }}
                    />
                    <Field.ErrorText>{typeof error === 'string' ? error : error?.message}</Field.ErrorText>
                  </Field.Root>
                )
              }}
            </form.Field>
          )
        })}
      </SimpleGrid>
      <Text role="status" mt={2} fontSize="sm" color="fg.muted">
        {status && (bik || status === 'manual') && t(status)}
      </Text>
    </fieldset>
  )
}
