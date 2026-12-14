'use client'

import { Button, Stack, Text } from '@chakra-ui/react'
import { type ChangeEvent, useState } from 'react'
import { Form } from '../src/lib/declarative'
import type { getBankDirectory } from '../src/lib/validators/ru'
import { BankDetailsPaste } from './bank-details-paste'

const demoBanks = [
  { bankName: 'Demo Bank', branch: 'North', bik: '049925225', corrAccount: '30101810400000000225' },
  { bankName: 'Demo Bank', branch: 'South', bik: '049926226', corrAccount: '30101810600000000226' },
]

export function BankDetailsDemo({
  locale,
  ready = true,
  enablePaste = false,
}: {
  locale: 'ru' | 'en'
  ready?: boolean
  enablePaste?: boolean
}) {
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
  const [edits, setEdits] = useState<Record<string, number>>({})
  const ru = locale === 'ru'

  function recordEdit(event: ChangeEvent<HTMLElement>) {
    setVerified(false)
    const { target } = event
    if (enablePaste && target instanceof HTMLInputElement && target.name.startsWith('details.')) {
      const { name } = target
      setEdits((previous) => ({ ...previous, [name]: (previous[name] ?? 0) + 1 }))
    }
  }

  return (
    <Stack
      gap={4}
      inert={!ready}
      borderWidth="1px"
      rounded="lg"
      p={{ base: 3, md: 5 }}
      onChange={recordEdit}
      onClickCapture={() => setVerified(false)}
    >
      <Button type="button" variant="outline" loading={loading} onClick={toggleDirectory}>
        {directory
          ? (ru ? 'Вернуться к учебным данным' : 'Use sample data')
          : (ru ? 'Загрузить справочник ЦБ' : 'Load Bank of Russia directory')}
      </Button>
      <Text role="status" fontSize="sm" color="fg.muted">
        {failed
          ? (ru ? 'ЦБ недоступен. Оставили учебные данные.' : 'Directory unavailable. Still using sample data.')
          : directory
          ? (
            <>
              {ru ? 'Банк России · ' : 'Bank of Russia · '}
              {directory.date} · {directory.banks.length} {ru
                ? 'записей. Ищите по названию, городу, БИК или корсчёту.'
                : 'entries. Search by name, city, BIK or correspondent account.'}
              {directory.stale && (ru
                ? ' Не удалось обновить, показана сохранённая копия.'
                : ' Refresh failed. Showing a cached copy.')}
            </>
          )
          : (
            <>
              {ru
                ? 'Учебный справочник. Найдите Demo Bank, выберите North и введите тестовый счёт 40817810700000000001. Используйте вымышленные данные.'
                : 'Sample directory. Find Demo Bank, choose North and enter test account 40817810700000000001. Use fictional details only.'}
            </>
          )}
      </Text>
      <Form
        initialValue={enablePaste ? { details: { payment: {}, kpp: '' } } : { payment: {} }}
        onSubmit={() => setVerified(true)}
      >
        <Form.Document.BankDetails
          name={enablePaste ? 'details.payment' : 'payment'}
          recipientType="individual"
          banks={directory?.banks ?? demoBanks}
        />
        {enablePaste && (
          <>
            <Form.Document.KPP name="details.kpp" label={ru ? 'КПП получателя' : 'Recipient KPP'} />
            <BankDetailsPaste locale={locale} edits={edits} />
          </>
        )}
        <Form.Button.Submit>{ru ? 'Проверить реквизиты' : 'Check details'}</Form.Button.Submit>
      </Form>
      {verified && (
        <Text role="status">{ru ? 'Формат и контрольные суммы проверены.' : 'Format and checksums verified.'}</Text>
      )}
    </Stack>
  )
}
