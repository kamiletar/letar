import {
  validateBankAccountWithBik,
  validateBik,
  validateInn10,
  validateInn12,
  validateKpp,
} from '@letar/forms-core/validators/ru'
import type { BankDetailsValue } from './bank-details'

type DetailsField = Exclude<keyof BankDetailsValue, 'bankName'> | 'kpp'
type SuggestionStatus = 'valid' | 'invalid' | 'conflict' | 'needs-bik'
type DetailsSuggestions = Partial<Record<DetailsField, { status: SuggestionStatus; values: string[] }>>

const labels = new Map<string, DetailsField>([
  ['получатель', 'recipientName'],
  ['наименование получателя', 'recipientName'],
  ['инн', 'inn'],
  ['кпп', 'kpp'],
  ['бик', 'bik'],
  ['бик банка', 'bik'],
  ['расчетный счет', 'account'],
  ['счет получателя', 'account'],
  ['р/с', 'account'],
  ['корреспондентский счет', 'corrAccount'],
  ['корр. счет', 'corrAccount'],
  ['к/с', 'corrAccount'],
])

export function getBankDetailsCandidateStatus(
  field: DetailsField,
  value: string,
  bik: string | undefined,
): SuggestionStatus {
  switch (field) {
    case 'recipientName':
      return 'valid'
    case 'inn':
      return /^\d+$/.test(value) && (validateInn10(value) || validateInn12(value)) ? 'valid' : 'invalid'
    case 'kpp':
      return validateKpp(value) ? 'valid' : 'invalid'
    case 'bik':
      return /^\d{9}$/.test(value) && validateBik(value) ? 'valid' : 'invalid'
    case 'account':
    case 'corrAccount': {
      const correspondent = field === 'corrAccount'
      if (!/^\d{20}$/.test(value) || (correspondent && !value.startsWith('301'))) { return 'invalid' }
      if (!bik) { return 'needs-bik' }
      return validateBankAccountWithBik(value, bik, correspondent) ? 'valid' : 'invalid'
    }
  }
}

export function parseBankDetails(text: string): DetailsSuggestions {
  const candidates = new Map<DetailsField, Set<string>>()

  for (const line of text.split(/\r\n|\n|\r/)) {
    const match = /^([^:]+):\s*(.+)$/.exec(line.trim())
    if (!match) { continue }
    const label = match[1].trim().toLowerCase().replaceAll('ё', 'е').replace(/\s+/g, ' ')
    const field = labels.get(label)
    if (!field) { continue }

    const value = match[2].trim()
    const groupedNumber = field === 'kpp' ? /^[\dA-Z\s]+$/i : /^[\d\s]+$/
    const normalized = field !== 'recipientName' && groupedNumber.test(value) ? value.replace(/\s/g, '') : value
    const values = candidates.get(field) ?? new Set<string>()
    values.add(normalized)
    candidates.set(field, values)
  }

  const bikValues = candidates.get('bik')
  const firstBik = bikValues?.values().next().value
  const bik = bikValues?.size === 1 && firstBik && getBankDetailsCandidateStatus('bik', firstBik, undefined) === 'valid'
    ? firstBik
    : undefined
  const suggestions: DetailsSuggestions = {}

  for (const [field, candidatesForField] of candidates) {
    const [first, ...rest] = candidatesForField
    suggestions[field] = {
      status: rest.length ? 'conflict' : getBankDetailsCandidateStatus(field, first, bik),
      values: [first, ...rest],
    }
  }

  return suggestions
}
