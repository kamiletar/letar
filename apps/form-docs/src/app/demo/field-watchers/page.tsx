'use client'

import { Code, Heading, Stack, Text, VStack } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const labels = {
  en: {
    cityName: 'City Name',
    slug: 'Slug (auto)',
    cityError: 'Enter a city name.',
    slugError: 'Enter a slug.',
    country: 'Country',
    currency: 'Currency (auto)',
    russia: 'Russia',
    usa: 'United States',
    france: 'France',
    japan: 'Japan',
    slugHeading: 'onFieldChange — auto slug',
    currencyHeading: 'Form.Watch — country → currency',
    cityLog: 'City submitted',
    countryLog: 'Country submitted',
    nameToSlug: 'Name → slug',
    countryToCurrency: 'Country → currency',
    log: 'Change log',
  },
  ru: {
    cityName: 'Название города',
    slug: 'Автоматический Slug',
    cityError: 'Введите название города.',
    slugError: 'Введите Slug.',
    country: 'Страна',
    currency: 'Автоматическая валюта',
    russia: 'Россия',
    usa: 'США',
    france: 'Франция',
    japan: 'Япония',
    slugHeading: 'onFieldChange — автоматический Slug',
    currencyHeading: 'Form.Watch — страна → валюта',
    cityLog: 'Данные города отправлены',
    countryLog: 'Данные страны отправлены',
    nameToSlug: 'Название → Slug',
    countryToCurrency: 'Страна → валюта',
    log: 'Журнал изменений',
  },
}

/**
 * Транслитерация кириллицы в slug
 */
function transliterate(text: string): string {
  const map: Record<string, string> = {
    а: 'a',
    б: 'b',
    в: 'v',
    г: 'g',
    д: 'd',
    е: 'e',
    ё: 'yo',
    ж: 'zh',
    з: 'z',
    и: 'i',
    й: 'y',
    к: 'k',
    л: 'l',
    м: 'm',
    н: 'n',
    о: 'o',
    п: 'p',
    р: 'r',
    с: 's',
    т: 't',
    у: 'u',
    ф: 'f',
    х: 'kh',
    ц: 'ts',
    ч: 'ch',
    ш: 'sh',
    щ: 'shch',
    ъ: '',
    ы: 'y',
    ь: '',
    э: 'e',
    ю: 'yu',
    я: 'ya',
    ' ': '-',
  }
  return text
    .toLowerCase()
    .split('')
    .map((c) => map[c] ?? c)
    .join('')
    .replace(/[^a-z0-9-]+/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

function makeCitySchema(copy: typeof labels.en) {
  return z
    .object({
      name: z
        .string()
        .min(1, copy.cityError)
        .meta({ ui: { title: copy.cityName } }),
      slug: z
        .string()
        .min(1, copy.slugError)
        .meta({ ui: { title: copy.slug } }),
    })
    .strip()
}

const citySchemas = { en: makeCitySchema(labels.en), ru: makeCitySchema(labels.ru) }

function makeCountrySchema(copy: typeof labels.en) {
  return z
    .object({
      country: z.enum(['RU', 'US', 'EU', 'JP']).meta({ ui: { title: copy.country } }),
      currency: z.string().meta({ ui: { title: copy.currency } }),
    })
    .strip()
}

const countrySchemas = { en: makeCountrySchema(labels.en), ru: makeCountrySchema(labels.ru) }

const currencyMap: Record<string, string> = { RU: 'RUB', US: 'USD', EU: 'EUR', JP: 'JPY' }

const countryOptions = (copy: typeof labels.en) => [
  { value: 'RU', title: copy.russia },
  { value: 'US', title: copy.usa },
  { value: 'EU', title: copy.france },
  { value: 'JP', title: copy.japan },
]

function FieldWatchersDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [log, setLog] = useState<string[]>([])
  const addLog = (msg: string) => setLog((prev) => [...prev.slice(-4), msg])

  return (
    <VStack gap={8} align="stretch">
      {/* Пример 1: onFieldChange */}
      <div>
        <Heading size="sm" mb={2}>
          {copy.slugHeading}
        </Heading>
        <Form
          schema={citySchemas[locale]}
          initialValue={{ name: '', slug: '' }}
          onSubmit={(data) => addLog(`${copy.cityLog}: ${JSON.stringify(data)}`)}
          onFieldChange={{
            name: (value, { setFieldValue }) => {
              addLog(`${copy.nameToSlug}: "${transliterate(String(value))}"`)
              setFieldValue('slug', transliterate(String(value ?? '')))
            },
          }}
        >
          <Stack gap={3}>
            <Form.Field.String name="name" />
            <Form.Field.String name="slug" />
          </Stack>
        </Form>
      </div>

      {/* Пример 2: Form.Watch */}
      <div>
        <Heading size="sm" mb={2}>
          {copy.currencyHeading}
        </Heading>
        <Form
          schema={countrySchemas[locale]}
          initialValue={{ country: 'RU', currency: 'RUB' }}
          onSubmit={(data) => addLog(`${copy.countryLog}: ${JSON.stringify(data)}`)}
        >
          <Stack gap={3}>
            <Form.Field.NativeSelect name="country" options={countryOptions(copy)} />
            <Form.Field.String name="currency" />
            <Form.Watch
              field="country"
              onChange={(value, { setFieldValue }) => {
                addLog(`${copy.countryToCurrency}: "${currencyMap[String(value)]}"`)
                setFieldValue('currency', currencyMap[String(value)] ?? '')
              }}
            />
          </Stack>
        </Form>
      </div>

      {/* Лог */}
      {log.length > 0 && (
        <VStack gap={1} align="stretch">
          <Text fontSize="xs" fontWeight="bold" color="fg.muted">
            {copy.log}
          </Text>
          {log.map((l, i) => (
            <Code key={i} fontSize="xs">
              {l}
            </Code>
          ))}
        </VStack>
      )}
    </VStack>
  )
}

export default function FieldWatchersDemoPage() {
  return (
    <DemoLocaleProvider>
      <FieldWatchersDemo />
    </DemoLocaleProvider>
  )
}
