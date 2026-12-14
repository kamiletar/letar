'use client'

import { Box, Button, HStack, Stack, Text } from '@chakra-ui/react'
import { resolveStaticFormText } from '@letar/forms-core/i18n'
import { useFormI18n } from '@letar/forms-react'
import { useEffect, useRef, useState } from 'react'
import {
  type AutofillFieldSnapshot,
  type AutofillProposal,
  type AutofillRequest,
  beginAutofillRequest,
  planAutofill,
  prepareAutofillChanges,
} from './autofill-plan'

type FieldValue = string | number | boolean | null | undefined
type SuggestedValue = AutofillProposal['proposedValue']

interface ReviewField {
  readonly path: string
  readonly label: string
  readonly value: FieldValue
  readonly edited: boolean
  /** Счётчик ручных правок. Запись группы из onWrite его не меняет. */
  readonly editRevision: number
}

interface ReviewSource {
  /** Новый ключ сбрасывает выбор, отмену и запрос предыдущего источника. */
  readonly id: string
  readonly load: (
    signal: AbortSignal,
  ) =>
    | readonly { readonly path: string; readonly value: unknown }[]
    | Promise<readonly { readonly path: string; readonly value: unknown }[]>
}

export interface ProviderAutofillReviewProps {
  /** Без источника сравнение скрыто, ручные поля продолжает контролировать приложение. */
  source?: ReviewSource
  /** Явный список разрешённых полей с актуальными значениями. */
  fields: readonly ReviewField[]
  /** Измените ключ при сбросе формы или замене набора разрешённых полей. */
  resetKey?: string | number
  /** Применяет изменения или восстанавливает прежние значения одной синхронной операцией. */
  onWrite: (
    changes: readonly { readonly path: string; readonly value: FieldValue }[],
    operation: 'apply' | 'undo',
  ) => void
}

const text = {
  review: { en: 'Review suggestions', ru: 'Проверить предложения' },
  cancel: { en: 'Cancel review', ru: 'Отменить просмотр' },
  apply: { en: 'Apply selected', ru: 'Применить выбранное' },
  undo: { en: 'Undo autofill', ru: 'Отменить автозаполнение' },
  compare: { en: 'Compare suggestions', ru: 'Сравнить предложения' },
  current: { en: 'Current', ru: 'Сейчас' },
  suggested: { en: 'Suggested', ru: 'Предложено' },
  selected: { en: 'Selected', ru: 'Выбрано' },
  pending: { en: 'Loading suggestions', ru: 'Загрузка предложений' },
  empty: { en: 'No new suggestions', ru: 'Новых предложений нет' },
  loadFailed: { en: 'Unable to load suggestions', ru: 'Не удалось получить предложения' },
  writeFailed: { en: 'Unable to update fields', ru: 'Не удалось обновить поля' },
  changed: { en: 'Edited during this review', ru: 'Изменено во время загрузки или просмотра' },
  ambiguous: { en: 'Choose one value for this field', ru: 'Выберите один вариант для этого поля' },
  applied: { en: 'Selected values applied', ru: 'Выбранные значения применены' },
  restored: { en: 'Previous values restored', ru: 'Прежние значения восстановлены' },
}

function snapshot(fields: readonly ReviewField[]) {
  return new Map<string, AutofillFieldSnapshot>(fields.map(({ path, value, edited, editRevision }) => [
    path,
    { value, touched: edited, revision: editRevision },
  ]))
}

function displayValue(value: FieldValue) {
  return value === null || value === undefined || (typeof value === 'string' && !value.trim()) ? '—' : String(value)
}

type PendingReview = {
  request: AutofillRequest
  plan: ReturnType<typeof planAutofill>
  selections: ReadonlyMap<string, SuggestedValue>
}

type AppliedReview = {
  fields: ReturnType<typeof snapshot>
  changes: ReturnType<typeof prepareAutofillChanges>['changes']
}

function ActiveReview({ source, fields, onWrite }: ProviderAutofillReviewProps & { source: ReviewSource }) {
  const i18n = useFormI18n()
  const t = (key: keyof typeof text) =>
    resolveStaticFormText(
      i18n,
      `providerAutofill.${key}`,
      (locale) => locale.split('-')[0] === 'ru' ? text[key].ru : text[key].en,
    )

  const currentFields = useRef(fields)
  useEffect(() => {
    currentFields.current = fields
  }, [fields])

  const version = useRef(0)
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])
  const [review, setReview] = useState<PendingReview>()
  const [undo, setUndo] = useState<AppliedReview>()
  const [pending, setPending] = useState(false)
  const [announcement, setAnnouncement] = useState<keyof typeof text>()

  const current = snapshot(fields)
  const prepared = review && prepareAutofillChanges(review.request, review.plan, current, review.selections)
  const proposals = prepared?.plan.proposals ?? []
  const selectedCount = prepared?.changes.length ?? 0
  const canUndo = undo && [...undo.fields].every(([path, previous]) => {
    const now = current.get(path)
    return now?.revision === previous.revision && now.touched === previous.touched
  }) && undo.changes.every(({ path, nextValue }) => current.get(path)?.value === nextValue)

  async function load() {
    controller.current?.abort()
    const active = new AbortController()
    controller.current = active
    const request = beginAutofillRequest(version.current, source.id, snapshot(fields))
    version.current = request.version
    setReview(undefined)
    setPending(true)
    setAnnouncement('pending')

    try {
      const candidates = await source.load(active.signal)
      if (active.signal.aborted) {
        return
      }
      const plan = planAutofill(
        request,
        { source: source.id, version: request.version, candidates },
        new Set(fields.map(({ path }) => path)),
        snapshot(currentFields.current),
      )
      setReview({
        request,
        plan,
        selections: new Map(
          plan.proposals.filter(({ selected }) => selected).map(
            ({ path, proposedValue }) => [path, proposedValue],
          ),
        ),
      })
      setAnnouncement(plan.proposals.length ? undefined : 'empty')
    } catch {
      if (!active.signal.aborted) {
        setAnnouncement('loadFailed')
      }
    } finally {
      if (!active.signal.aborted) {
        setPending(false)
      }
    }
  }

  function choose(path: string, value: SuggestedValue, checked: boolean) {
    setReview((previous) => {
      if (!previous) {
        return previous
      }
      const selections = new Map(previous.selections)
      if (checked) {
        selections.set(path, value)
      } else {
        selections.delete(path)
      }
      return { ...previous, selections }
    })
  }

  function cancel() {
    controller.current?.abort()
    setPending(false)
    setReview(undefined)
    setAnnouncement(undefined)
  }

  function apply() {
    if (!prepared?.changes.length) {
      return
    }
    try {
      onWrite(prepared.changes.map(({ path, nextValue }) => ({ path, value: nextValue })), 'apply')
      setUndo({ fields: current, changes: prepared.changes })
      setReview(undefined)
      setAnnouncement('applied')
    } catch {
      setAnnouncement('writeFailed')
    }
  }

  function restore() {
    if (!canUndo || !undo) {
      return
    }
    try {
      cancel()
      onWrite(undo.changes.map(({ path, previousValue }) => ({ path, value: previousValue })), 'undo')
      setUndo(undefined)
      setAnnouncement('restored')
    } catch {
      setAnnouncement('writeFailed')
    }
  }

  return (
    <Stack gap={3}>
      <HStack flexWrap="wrap" gap={2}>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => {
            void load()
          }}
        >
          {t('review')}
        </Button>
        {(pending || proposals.length > 0) && (
          <Button type="button" variant="ghost" onClick={cancel}>{t('cancel')}</Button>
        )}
        {canUndo && <Button type="button" variant="outline" onClick={restore}>{t('undo')}</Button>}
      </HStack>
      <Text role="status">{review && proposals.length === 0 ? t('empty') : announcement && t(announcement)}</Text>
      {proposals.length > 0 && (
        <Stack asChild gap={3}>
          <fieldset>
            <legend>{t('compare')}</legend>
            {proposals.map((proposal) => {
              const label = fields.find(({ path }) => path === proposal.path)?.label ?? proposal.path
              const suggested = displayValue(proposal.proposedValue)
              return (
                <Box key={JSON.stringify([proposal.path, proposal.proposedValue])} borderWidth="1px" rounded="md" p={3}>
                  <HStack asChild align="start" gap={2}>
                    <label>
                      <input
                        type="checkbox"
                        aria-label={`${label}: ${suggested}`}
                        checked={proposal.selected}
                        disabled={proposal.status === 'field-changed'}
                        onChange={(event) =>
                          choose(proposal.path, proposal.proposedValue, event.target.checked)}
                      />
                      <Text asChild fontWeight="semibold">
                        <span>{label}</span>
                      </Text>
                    </label>
                  </HStack>
                  <Text>
                    {t('current')}: <span>{displayValue(proposal.currentValue)}</span>
                  </Text>
                  <Text>
                    {t('suggested')}: <span>{suggested}</span>
                  </Text>
                  {proposal.status === 'field-changed' && <Text color="fg.muted">{t('changed')}</Text>}
                  {proposal.status === 'choice-required' && <Text color="fg.muted">{t('ambiguous')}</Text>}
                </Box>
              )
            })}
            <Text>{t('selected')}: {selectedCount}</Text>
            <Button type="button" disabled={selectedCount === 0} onClick={apply}>{t('apply')}</Button>
          </fieldset>
        </Stack>
      )}
    </Stack>
  )
}

/** Chakra-панель подтверждения изменений из провайдера. Поля и запись значений ведёт потребитель. */
export function ProviderAutofillReview(props: ProviderAutofillReviewProps) {
  const { source, resetKey } = props
  return source
    ? <ActiveReview key={JSON.stringify([source.id, resetKey])} {...props} source={source} />
    : null
}
