'use client'

import { demoCopy, type DemoLocale } from '@/lib/demo-copy'
import { Button, Heading, HStack, Stack } from '@chakra-ui/react'
import { Form, FormI18nProvider } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const translations: Record<string, Record<string, { title: string; placeholder?: string }>> = {
  en: {
    name: { title: 'Product Name', placeholder: 'Enter name' },
    description: { title: 'Description', placeholder: 'Product description...' },
    price: { title: 'Price ($)' },
    active: { title: 'Active product' },
  },
  ru: {
    name: { title: 'Название товара', placeholder: 'Введите название' },
    description: { title: 'Описание', placeholder: 'Описание товара...' },
    price: { title: 'Цена (₽)' },
    active: { title: 'Активный товар' },
  },
}

function I18nDemoContent() {
  const initialLocale = useDemoLocale()
  const [selectedLocale, setLocale] = useState<DemoLocale | null>(null)
  const locale = selectedLocale ?? initialLocale
  const [submitted, setSubmitted] = useState<unknown>(null)
  const t = translations[locale]!
  const chooseLocale = (next: DemoLocale) => {
    setSubmitted(null)
    setLocale(next)
  }

  const Schema = z.object({
    name: z.string().trim().min(1, locale === 'ru' ? 'Введите название товара.' : 'Enter a product name.').meta({
      ui: { title: t.name.title, placeholder: t.name.placeholder },
    }),
    description: z.string().meta({ ui: { title: t.description.title, placeholder: t.description.placeholder } }),
    price: z.number().meta({ ui: { title: t.price.title } }),
    active: z.boolean().meta({ ui: { title: t.active.title } }),
  })

  return (
    <FormI18nProvider locale={locale}>
      <Stack gap={4} lang={locale}>
        <Heading size="xl">{locale === 'ru' ? 'Локализация формы' : 'Form localization'}</Heading>
        <HStack>
          <Button
            size="sm"
            variant={locale === 'en' ? 'solid' : 'outline'}
            aria-pressed={locale === 'en'}
            lang="en"
            onClick={() => chooseLocale('en')}
          >
            English
          </Button>
          <Button
            size="sm"
            variant={locale === 'ru' ? 'solid' : 'outline'}
            aria-pressed={locale === 'ru'}
            lang="ru"
            onClick={() => chooseLocale('ru')}
          >
            Русский
          </Button>
        </HStack>

        <Form
          key={locale}
          schema={Schema}
          initialValue={{ name: '', description: '', price: 0, active: true }}
          onSubmit={(data) => setSubmitted(data)}
        >
          <Stack gap={3}>
            <Form.Field.String name="name" />
            <Form.Field.Textarea name="description" />
            <Form.Field.Number name="price" />
            <Form.Field.Switch name="active" />
            <Form.DebugValues showInProduction title={demoCopy[locale].values} />
            <Form.Button.Submit>{locale === 'ru' ? 'Сохранить' : 'Save'}</Form.Button.Submit>
          </Stack>
        </Form>

        <SubmittedDataPreview data={submitted} title={demoCopy[locale].submitted} />
      </Stack>
    </FormI18nProvider>
  )
}

export default function I18nDemoPage() {
  return (
    <DemoLocaleProvider>
      <I18nDemoContent />
    </DemoLocaleProvider>
  )
}
