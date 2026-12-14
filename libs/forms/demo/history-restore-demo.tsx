'use client'

import { Button, Heading, HStack, NativeSelect, Stack, Text } from '@chakra-ui/react'
import { Form, type HistoryEntry, useDeclarativeForm, useFormHistory } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'

const countryOptions = [
  { value: 'RU', label: 'Россия' },
  { value: 'DE', label: 'Германия' },
]
const cityOptions = [
  { value: 'msk', label: 'Москва' },
  { value: 'ber', label: 'Берлин' },
]
const schema = z.object({
  rows: z.array(z.object({ id: z.string(), name: z.string(), note: z.string() })),
  country: z.enum(['RU', 'DE']),
  city: z.string(),
}).superRefine(({ country, city }, context) => {
  if (city && city !== (country === 'RU' ? 'msk' : 'ber')) {
    context.addIssue({ code: 'custom', path: ['city'], message: 'Выбранный город не соответствует стране.' })
  }
})
type Draft = z.infer<typeof schema>
const records = {
  first: {
    country: 'RU',
    city: 'msk',
    rows: [{ id: 'a', name: 'Пункт А', note: '' }, { id: 'b', name: 'Пункт Б', note: '' }],
  },
  second: {
    country: 'DE',
    city: 'ber',
    rows: [{ id: 'a', name: 'Отдел А', note: '' }, { id: 'b', name: 'Отдел Б', note: '' }],
  },
} satisfies Record<string, Draft>
type RecordName = keyof typeof records
const rowName = { arrayPath: 'rows', keyField: 'id', key: 'a', path: 'name' }

function ComparisonFields({ saved, record }: { saved: Draft; record: RecordName }) {
  const { form } = useDeclarativeForm()
  const history = useFormHistory<Draft>(form, { debounceMs: 160, keyboard: false, persistKey: `history-${record}` })
  const [pick, setPick] = useState<HistoryEntry<Draft>>()
  const [field, setField] = useState<'rowName' | 'country'>('rowName')
  const target = field === 'rowName' ? rowName : 'country'
  const version = pick ?? history.history[0]
  const versionIndex = history.history.indexOf(version)

  return (
    <form.Subscribe selector={(state: { values: Draft }) => state.values}>
      {(values: Draft) => {
        const comparison = history.comparePath(target, saved)
        const restorable = versionIndex >= 0 && history.comparePath(target, version.values).status === 'changed'

        return (
          <Stack gap={4}>
            <HStack gap={3} align="start" flexWrap="wrap">
              <NativeSelect.Root width="auto">
                <NativeSelect.Field
                  aria-label="Поле для восстановления"
                  value={field}
                  onChange={(event) => setField(event.target.value === 'country' ? 'country' : 'rowName')}
                >
                  <option value="rowName">Название строки А</option>
                  <option value="country">Страна</option>
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
              <NativeSelect.Root width="auto" disabled={history.history.length === 0}>
                <NativeSelect.Field
                  aria-label="Версия для восстановления"
                  value={versionIndex < 0 ? 'unavailable' : versionIndex}
                  onChange={(event) => setPick(history.history[Number(event.target.value)])}
                >
                  {versionIndex < 0 && <option value="unavailable">Снимок недоступен</option>}
                  {history.history.map((entry, index) => (
                    <option key={entry.timestamp + '-' + index} value={index}>Версия {index + 1}</option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
              <Button
                type="button"
                disabled={!restorable}
                onClick={() => {
                  void history.restorePath(target, version, { revalidate: field === 'country' ? ['city'] : [] })
                }}
              >
                Восстановить
              </Button>
            </HStack>
            <Text role="status" aria-label="Сравнение с сохранением" color="fg.muted">
              {comparison.status === 'unavailable'
                ? 'Сравнение недоступно.'
                : `${comparison.status === 'changed' ? 'Есть изменения' : 'Совпадает с сохранённым'}. Сохранено: ${
                  String(comparison.saved)
                }. Сейчас: ${String(comparison.current)}.`}
            </Text>
            <HStack flexWrap="wrap">
              <Button type="button" variant="outline" disabled={!history.canUndo} onClick={history.undo}>
                Отменить действие
              </Button>
              <Button type="button" variant="outline" disabled={!history.canRedo} onClick={history.redo}>
                Повторить действие
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => form.moveFieldValues('rows', 1, 0)}
              >
                Поменять строки местами
              </Button>
            </HStack>
            {values.rows.map((row, index) => (
              <Stack asChild key={row.id} gap={3} minW={0} borderWidth="1px" borderRadius="md" p={3}>
                <fieldset>
                  <Text asChild>
                    <legend>{row.id === 'a' ? 'Строка А' : 'Строка Б'}</legend>
                  </Text>
                  <Form.Field.String name={`rows[${index}].name`} label="Название" />
                  <Form.Field.String name={`rows[${index}].note`} label="Примечание" />
                </fieldset>
              </Stack>
            ))}
            <Form.Field.Select name="country" label="Страна" options={countryOptions} />
            <Form.Field.Select name="city" label="Город" options={cityOptions} dependsOn="country" />
            <Form.Button.Submit>Сохранить запись</Form.Button.Submit>
          </Stack>
        )
      }}
    </form.Subscribe>
  )
}

function RecordForm({ record }: { record: RecordName }) {
  const initialValue = records[record]
  const [saved, setSaved] = useState<Draft>(initialValue)

  return (
    <Form initialValue={initialValue} schema={schema} onSubmit={setSaved}>
      <ComparisonFields saved={saved} record={record} />
    </Form>
  )
}

export function HistoryCompareExample() {
  const [record, setRecord] = useState<RecordName>('first')

  return (
    <Stack asChild gap={4} scrollMarginTop={20}>
      <section id="history-compare" aria-labelledby="history-compare-title">
        <Heading id="history-compare-title" size="md">Сравнение и восстановление</Heading>
        <Text color="fg.muted">
          Измените название строки А и примечание в строке Б, поменяйте строки местами и восстановите название из первой
          версии. Примечание останется. Чтобы проверить зависимость, смените страну и город, затем восстановите только
          страну. Сохранение обновляет эталон для сравнения в этой записи.
        </Text>
        <NativeSelect.Root width="auto" alignSelf="start">
          <NativeSelect.Field
            aria-label="Учебная запись"
            value={record}
            onChange={(event) => setRecord(event.target.value === 'second' ? 'second' : 'first')}
          >
            <option value="first">Запись 1</option>
            <option value="second">Запись 2</option>
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
        <RecordForm key={record} record={record} />
      </section>
    </Stack>
  )
}
