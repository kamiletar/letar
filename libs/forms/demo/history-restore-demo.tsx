'use client'

import { Button, Code, Heading, HStack, NativeSelect, Stack, Text } from '@chakra-ui/react'
import { type ReactNode, useId, useState } from 'react'
import { z } from 'zod/v4'
import { Form, useDeclarativeForm } from '../src/lib/declarative'
import { type HistoryEntry, useFormHistory } from '../src/lib/history'
import { FormI18nProvider } from '../src/lib/i18n'

const labels = {
  ru: {
    heading: 'Сравнение и восстановление',
    instructions:
      'Измените название строки А и примечание в строке Б, поменяйте строки местами и восстановите название из первой версии. Примечание останется. Затем смените страну и город и восстановите только страну.',
    sampleNote:
      'Введите вымышленное значение в закрытое поле и проверьте выбранный снимок. Смена записи начинает новую историю.',
    record: 'Учебная запись',
    first: 'Запись 1',
    second: 'Запись 2',
    target: 'Поле для восстановления',
    version: 'Версия для восстановления',
    rowName: 'Название строки А',
    country: 'Страна',
    city: 'Город',
    russia: 'Россия',
    germany: 'Германия',
    moscow: 'Москва',
    berlin: 'Берлин',
    cityError: 'Выбранный город не соответствует стране.',
    unavailable: 'Сравнение недоступно.',
    unavailableVersion: 'Снимок недоступен',
    comparison: 'Сравнение с сохранением',
    changed: 'Есть изменения',
    unchanged: 'Совпадает с сохранённым',
    saved: 'Сохранено',
    current: 'Сейчас',
    versionPrefix: 'Версия',
    restore: 'Восстановить',
    undo: 'Отменить действие',
    redo: 'Повторить действие',
    swap: 'Поменять строки местами',
    rowA: 'Строка А',
    rowB: 'Строка Б',
    name: 'Название',
    note: 'Примечание',
    privateNote: 'Закрытое поле',
    snapshotToggle: 'Посмотреть выбранный снимок',
    snapshot: 'Выбранный снимок',
    save: 'Сохранить запись',
  },
  en: {
    heading: 'Restore a field from history',
    instructions:
      'Edit the name in Row A and the note in Row B. Swap the rows and restore the name from the first version. The note stays in Row B. Then change the country and city and restore only the country.',
    sampleNote:
      'Enter a made-up value in Private note and check the selected snapshot. Switching records starts a new history.',
    record: 'Record',
    first: 'Record 1',
    second: 'Record 2',
    target: 'Field to restore',
    version: 'Version to restore',
    rowName: 'Name in Row A',
    country: 'Country',
    city: 'City',
    russia: 'Russia',
    germany: 'Germany',
    moscow: 'Moscow',
    berlin: 'Berlin',
    cityError: 'The city must match the country.',
    unavailable: 'Comparison unavailable.',
    unavailableVersion: 'Snapshot unavailable',
    comparison: 'Comparison with saved record',
    changed: 'Changed',
    unchanged: 'Matches the saved record',
    saved: 'Saved',
    current: 'Current',
    versionPrefix: 'Version',
    restore: 'Restore field',
    undo: 'Undo',
    redo: 'Redo',
    swap: 'Swap rows',
    rowA: 'Row A',
    rowB: 'Row B',
    name: 'Name',
    note: 'Note',
    privateNote: 'Private note',
    snapshotToggle: 'View selected snapshot',
    snapshot: 'Selected snapshot',
    save: 'Save record',
  },
}
type Locale = keyof typeof labels
type Labels = (typeof labels)[Locale]

const schema = z.object({
  rows: z.array(z.object({ id: z.string(), name: z.string(), note: z.string() })),
  country: z.enum(['RU', 'DE']),
  city: z.string(),
  privateNote: z.string().optional(),
})
type Draft = z.infer<typeof schema>

function withCityValidation(locale: Locale) {
  return schema.superRefine(({ country, city }, context) => {
    if (city && city !== (country === 'RU' ? 'msk' : 'ber')) {
      context.addIssue({ code: 'custom', path: ['city'], message: labels[locale].cityError })
    }
  })
}

const schemas = { ru: withCityValidation('ru'), en: withCityValidation('en') }
const records = {
  first: { country: 'RU', city: 'msk', names: { ru: ['Пункт А', 'Пункт Б'], en: ['Pickup A', 'Pickup B'] } },
  second: { country: 'DE', city: 'ber', names: { ru: ['Отдел А', 'Отдел Б'], en: ['Office A', 'Office B'] } },
} as const
type RecordName = keyof typeof records
const rowName = { arrayPath: 'rows', keyField: 'id', key: 'a', path: 'name' }
const sensitivePaths = ['privateNote']

function ComparisonFields({ saved, record, text }: { saved: Draft; record: RecordName; text: Labels }) {
  const { form } = useDeclarativeForm()
  const history = useFormHistory<Draft>(form, {
    debounceMs: 160,
    keyboard: false,
    persistKey: `history-${record}`,
    sensitivePaths,
  })
  const [pick, setPick] = useState<HistoryEntry<Draft>>()
  const [field, setField] = useState<'rowName' | 'country'>('rowName')
  const fieldId = useId()
  const versionId = useId()
  const target = field === 'rowName' ? rowName : 'country'
  const version = pick ?? history.history[0]
  const versionIndex = history.history.indexOf(version)

  return (
    <form.Subscribe selector={(state: { values: Draft }) => state.values}>
      {(values: Draft) => {
        const comparison = history.comparePath(target, saved)
        const restorable = versionIndex >= 0 && history.comparePath(target, version.values).status === 'changed'

        return (
          <Stack gap={4} minW={0}>
            <HStack gap={3} align="end" flexWrap="wrap">
              <Stack gap={1} minW={0} maxW="full">
                <Text asChild fontSize="sm">
                  <label htmlFor={fieldId}>{text.target}</label>
                </Text>
                <NativeSelect.Root width="auto">
                  <NativeSelect.Field
                    id={fieldId}
                    value={field}
                    onChange={(event) => setField(event.target.value === 'country' ? 'country' : 'rowName')}
                  >
                    <option value="rowName">{text.rowName}</option>
                    <option value="country">{text.country}</option>
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Stack>
              <Stack gap={1} minW={0} maxW="full">
                <Text asChild fontSize="sm">
                  <label htmlFor={versionId}>{text.version}</label>
                </Text>
                <NativeSelect.Root width="auto" disabled={history.history.length === 0}>
                  <NativeSelect.Field
                    id={versionId}
                    value={versionIndex < 0 ? 'unavailable' : versionIndex}
                    onChange={(event) => setPick(history.history[Number(event.target.value)])}
                  >
                    {versionIndex < 0 && <option value="unavailable">{text.unavailableVersion}</option>}
                    {history.history.map((entry, index) => (
                      <option key={`${entry.timestamp}-${index}`} value={index}>
                        {text.versionPrefix} {index + 1}
                      </option>
                    ))}
                  </NativeSelect.Field>
                  <NativeSelect.Indicator />
                </NativeSelect.Root>
              </Stack>
              <Button
                type="button"
                disabled={!restorable}
                _focus={{ outline: '2px solid', outlineColor: 'fg', outlineOffset: '2px' }}
                onClick={() => {
                  void history.restorePath(target, version, { revalidate: field === 'country' ? ['city'] : [] })
                }}
              >
                {text.restore}
              </Button>
            </HStack>
            <Text role="status" aria-label={text.comparison} color="fg.muted" overflowWrap="anywhere">
              {comparison.status === 'unavailable'
                ? text.unavailable
                : `${comparison.status === 'changed' ? text.changed : text.unchanged}. ${text.saved}: ${
                  String(comparison.saved)
                }. ${text.current}: ${String(comparison.current)}.`}
            </Text>
            <HStack flexWrap="wrap">
              <Button type="button" variant="outline" disabled={!history.canUndo} onClick={history.undo}>
                {text.undo}
              </Button>
              <Button type="button" variant="outline" disabled={!history.canRedo} onClick={history.redo}>
                {text.redo}
              </Button>
              <Button type="button" variant="outline" onClick={() => form.moveFieldValues('rows', 1, 0)}>
                {text.swap}
              </Button>
            </HStack>
            {values.rows.map((row, index) => (
              <Stack asChild key={row.id} gap={3} minW={0} borderWidth="1px" borderRadius="md" p={3}>
                <fieldset>
                  <Text asChild>
                    <legend>{row.id === 'a' ? text.rowA : text.rowB}</legend>
                  </Text>
                  <Form.Field.String name={`rows[${index}].name`} label={text.name} />
                  <Form.Field.String name={`rows[${index}].note`} label={text.note} />
                </fieldset>
              </Stack>
            ))}
            <Form.Field.Select
              name="country"
              label={text.country}
              options={[{ value: 'RU', label: text.russia }, { value: 'DE', label: text.germany }]}
            />
            <Form.Field.Select
              name="city"
              label={text.city}
              options={[{ value: 'msk', label: text.moscow }, { value: 'ber', label: text.berlin }]}
              dependsOn="country"
            />
            <Form.Field.Password name="privateNote" label={text.privateNote} />
            <details>
              <summary>{text.snapshotToggle}</summary>
              <section aria-label={text.snapshot}>
                <Code asChild display="block" whiteSpace="pre-wrap" overflowWrap="anywhere" p={3}>
                  <pre>{versionIndex >= 0 ? JSON.stringify(version.values, null, 2) : text.unavailableVersion}</pre>
                </Code>
              </section>
            </details>
            <Form.Button.Submit>{text.save}</Form.Button.Submit>
          </Stack>
        )
      }}
    </form.Subscribe>
  )
}

function RecordForm({ record, locale }: { record: RecordName; locale: Locale }) {
  const [initialValue] = useState<Draft>(() => {
    const { country, city, names } = records[record]
    const [first, second] = names[locale]
    return {
      country,
      city,
      rows: [{ id: 'a', name: first, note: '' }, { id: 'b', name: second, note: '' }],
      privateNote: '',
    }
  })
  const [saved, setSaved] = useState(initialValue)

  return (
    <FormI18nProvider locale={locale}>
      <Form
        initialValue={initialValue}
        schema={schemas[locale]}
        onSubmit={({ rows, country, city }) => setSaved({ rows, country, city })}
      >
        <ComparisonFields saved={saved} record={record} text={labels[locale]} />
      </Form>
    </FormI18nProvider>
  )
}

export function HistoryCompareExample({
  id = 'history-compare',
  locale = 'ru',
  ready = true,
  children,
}: { id?: string; locale?: Locale; ready?: boolean; children?: ReactNode } = {}) {
  const [record, setRecord] = useState<RecordName>('first')
  const recordId = useId()
  const text = labels[locale]

  return (
    <Stack asChild gap={4} minW={0} scrollMarginTop={20}>
      <section id={id} aria-labelledby={`${id}-title`} inert={!ready}>
        <Heading id={`${id}-title`} size="md">{text.heading}</Heading>
        <Text color="fg.muted">{text.instructions}</Text>
        <Text color="fg.muted">{text.sampleNote}</Text>
        <Stack gap={1} alignSelf="start" maxW="full">
          <Text asChild fontSize="sm">
            <label htmlFor={recordId}>{text.record}</label>
          </Text>
          <NativeSelect.Root width="auto">
            <NativeSelect.Field
              id={recordId}
              value={record}
              onChange={(event) => setRecord(event.target.value === 'second' ? 'second' : 'first')}
            >
              <option value="first">{text.first}</option>
              <option value="second">{text.second}</option>
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Stack>
        <RecordForm key={`${record}-${locale}`} record={record} locale={locale} />
        {children}
      </section>
    </Stack>
  )
}
