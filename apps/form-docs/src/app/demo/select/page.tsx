'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Heading, Stack } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const labels = {
  en: {
    framework: 'Select',
    plan: 'RadioGroup',
    agree: 'I agree to terms',
    notifications: 'Enable notifications',
    category: 'Select with onCreate',
    newCategory: 'New category',
    roofing: 'Roofing',
    walls: 'Walls',
    free: 'Free',
    pro: 'Pro',
    enterprise: 'Enterprise',
    heading: 'Selection Fields',
  },
  ru: {
    framework: 'Выбор фреймворка (Select)',
    plan: 'Выбор тарифа (RadioGroup)',
    agree: 'Принимаю условия',
    notifications: 'Включить уведомления',
    category: 'Категория (Select с onCreate)',
    newCategory: 'Новая категория',
    roofing: 'Кровля',
    walls: 'Стены',
    free: 'Бесплатный',
    pro: 'Профессиональный',
    enterprise: 'Корпоративный',
    heading: 'Поля выбора',
  },
}

function makeSchema(copy: typeof labels.en) {
  return z.object({
    framework: z.string().meta({ ui: { title: copy.framework } }),
    plan: z.enum(['free', 'pro', 'enterprise']).meta({ ui: { title: copy.plan } }),
    agree: z.boolean().meta({ ui: { title: copy.agree } }),
    notifications: z.boolean().meta({ ui: { title: copy.notifications } }),
    category: z.string().meta({ ui: { title: copy.category } }),
  })
}

const schemas = { en: makeSchema(labels.en), ru: makeSchema(labels.ru) }

const frameworkOptions = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular' },
  { value: 'svelte', label: 'Svelte' },
]

/** Имитация окна создания записи в приложении: задержка вместо диалога */
function fakeCreateDialog(label: string): Promise<{ label: string; value: string }> {
  return new Promise((resolve) => {
    setTimeout(() => resolve({ label, value: `new-${Date.now()}` }), 400)
  })
}

const categoryOptions = (copy: typeof labels.en) => [
  { value: 'roof', label: copy.roofing },
  { value: 'walls', label: copy.walls },
]

const planOptions = (copy: typeof labels.en) => [
  { value: 'free', label: copy.free },
  { value: 'pro', label: copy.pro },
  { value: 'enterprise', label: copy.enterprise },
]

function SelectDemo() {
  const locale = useDemoLocale()
  const copy = labels[locale]
  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <Form
      schema={schemas[locale]}
      initialValue={{ framework: '', plan: 'free', agree: false, notifications: true, category: '' }}
      onSubmit={(data) => setSubmitted(data)}
    >
      <Stack gap={4}>
        <Heading size="sm">{copy.heading}</Heading>
        <Form.Field.Select name="framework" options={frameworkOptions} />
        <Form.Field.Select
          name="category"
          options={categoryOptions(copy)}
          onCreate={() => fakeCreateDialog(copy.newCategory)}
        />
        <Form.Field.RadioGroup name="plan" options={planOptions(copy)} />
        <Form.Field.Checkbox name="agree" />
        <Form.Field.Switch name="notifications" />
        <Form.DebugValues title={demoCopy[locale].values} showInProduction />
        <Form.Button.Submit>{demoCopy[locale].submit}</Form.Button.Submit>
        <SubmittedDataPreview data={submitted} />
      </Stack>
    </Form>
  )
}

export default function SelectDemoPage() {
  return (
    <DemoLocaleProvider>
      <SelectDemo />
    </DemoLocaleProvider>
  )
}
