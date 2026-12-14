'use client'

import { Button, HStack, Text } from '@chakra-ui/react'
import { resolveStaticFormText } from '@letar/forms-core/i18n'
import { useFormI18n } from '@letar/forms-react'
import { useState } from 'react'
import type { FormPersistenceResult } from './form-persistence'

const draftCopy = {
  pending: { en: 'Waiting to save the draft on this device…', ru: 'Ожидание записи черновика на этом устройстве…' },
  saved: { en: 'Draft saved on this device at {time}', ru: 'Черновик сохранён на этом устройстве в {time}' },
  error: { en: 'Your latest changes were not saved.', ru: 'Последние изменения не сохранены.' },
  serialization: {
    en: 'Your latest changes could not be saved. Edit the values to try again.',
    ru: 'Последние изменения не сохранены. Измените значения, чтобы повторить запись.',
  },
  retry: { en: 'Retry', ru: 'Повторить' },
}

export function FormPersistenceNotice({
  status,
  failure,
  savedAt,
  retry,
}: Pick<FormPersistenceResult<unknown>, 'status' | 'failure' | 'savedAt' | 'retry'>) {
  const i18n = useFormI18n()
  const [retryFocused, setRetryFocused] = useState(false)
  const translate = (key: keyof typeof draftCopy) =>
    resolveStaticFormText(
      i18n,
      `formPersistence.status.${key}`,
      (locale) => draftCopy[key][locale.split('-')[0] === 'ru' ? 'ru' : 'en'],
    )
  const canRetry = status === 'error' && failure === 'storage'
  let message = ''
  if (status === 'pending') {
    message = translate('pending')
  } else if (status === 'saved' && savedAt !== null) {
    const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(savedAt)
    message = translate('saved').replace('{time}', time)
  } else if (status === 'error') {
    message = translate(failure === 'serialization' ? 'serialization' : 'error')
  }

  return (
    <HStack flexWrap="wrap" gap={2}>
      <Text role="status" aria-atomic="true" color={status === 'error' ? 'fg.error' : 'fg.muted'} fontSize="sm">
        {message}
      </Text>
      {(canRetry || retryFocused) && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-disabled={!canRetry}
          onFocus={() => setRetryFocused(true)}
          onBlur={() => setRetryFocused(false)}
          onClick={() => {
            if (canRetry) { retry() }
          }}
        >
          {translate('retry')}
        </Button>
      )}
    </HStack>
  )
}
