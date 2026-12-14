'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Heading, Separator, Stack } from '@chakra-ui/react'
import { Form, useDeclarativeForm } from '@letar/forms'
import { type RefObject, useEffect, useRef, useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'
import { FieldsAllShell } from './fields-all-shell'

const fieldsCopy = {
  en: {
    text: 'Text',
    number: 'Number',
    selection: 'Selection',
    specialized: 'Date and specialized fields',
    name: 'Name',
    namePlaceholder: 'Anna',
    nameError: 'Enter a name.',
    bio: 'About you',
    bioPlaceholder: 'A few words about you',
    age: 'Age',
    framework: 'Framework',
    frameworkError: 'Choose a framework.',
    agree: 'Accept terms',
    birthday: 'Date of birth',
    phone: 'Phone',
  },
  ru: {
    text: 'Текст',
    number: 'Число',
    selection: 'Выбор',
    specialized: 'Дата и специальные поля',
    name: 'Имя',
    namePlaceholder: 'Анна',
    nameError: 'Введите имя.',
    bio: 'О себе',
    bioPlaceholder: 'Несколько слов о себе',
    age: 'Возраст',
    framework: 'Фреймворк',
    frameworkError: 'Выберите фреймворк.',
    agree: 'Принять условия',
    birthday: 'Дата рождения',
    phone: 'Телефон',
  },
}

function makeSchema(copy: typeof fieldsCopy.en) {
  return z.object({
    name: z.string().trim().min(1, copy.nameError).meta({
      ui: { title: copy.name, placeholder: copy.namePlaceholder },
    }),
    bio: z.string().optional().meta({ ui: { title: copy.bio, placeholder: copy.bioPlaceholder } }),
    age: z.number().optional().meta({ ui: { title: copy.age } }),
    framework: z.string().trim().min(1, copy.frameworkError).meta({ ui: { title: copy.framework } }),
    agree: z.boolean().optional().meta({ ui: { title: copy.agree } }),
    birthday: z.string().optional().meta({ ui: { title: copy.birthday } }),
    phone: z.string().optional().meta({ ui: { title: copy.phone } }),
  })
}

const schemas = { en: makeSchema(fieldsCopy.en), ru: makeSchema(fieldsCopy.ru) }

const frameworkOptions = [
  { value: 'react', label: 'React' },
  { value: 'vue', label: 'Vue' },
  { value: 'angular', label: 'Angular' },
]

type SubmitState = { isSubmitting: boolean; isValid: boolean; submissionAttempts: number }

function FocusInvalidField({ scope }: { scope: RefObject<HTMLDivElement | null> }) {
  const { form } = useDeclarativeForm()
  const handledAttempt = useRef(0)

  useEffect(() => {
    let frame = 0
    const subscription = form.store.subscribe(() => {
      const { isSubmitting, isValid, submissionAttempts }: SubmitState = form.state
      if (submissionAttempts === 0) { handledAttempt.current = 0 }
      if (isSubmitting || isValid || handledAttempt.current === submissionAttempts) { return }

      handledAttempt.current = submissionAttempts
      cancelAnimationFrame(frame)
      const selector = form.getFieldMeta('name')?.errors.length
        ? '[data-field-name="name"]'
        : '[data-field-name="framework"] [role="combobox"]'
      frame = requestAnimationFrame(() => scope.current?.querySelector<HTMLElement>(selector)?.focus())
    })
    return () => {
      cancelAnimationFrame(frame)
      subscription.unsubscribe()
    }
  }, [form, scope])

  return null
}

function FieldsAllDemo() {
  const locale = useDemoLocale()
  const copy = fieldsCopy[locale]
  const schema = schemas[locale]
  const [submitted, setSubmitted] = useState<unknown>(null)
  const fieldScope = useRef<HTMLDivElement>(null)
  const clearSubmitted = () => setSubmitted(null)

  return (
    <Form
      schema={schema}
      initialValue={{ name: '', bio: '', age: 0, framework: '', agree: false, birthday: '', phone: '' }}
      onSubmit={(data) => setSubmitted(schema.parse(data))}
      onFieldChange={{
        name: clearSubmitted,
        bio: clearSubmitted,
        age: clearSubmitted,
        framework: clearSubmitted,
        agree: clearSubmitted,
        birthday: clearSubmitted,
        phone: clearSubmitted,
      }}
    >
      <Stack ref={fieldScope} gap={4}>
        <FocusInvalidField scope={fieldScope} />
        <Heading size="sm">{copy.text}</Heading>
        <Form.Field.String name="name" />
        <Form.Field.Textarea name="bio" />
        <Separator />
        <Heading size="sm">{copy.number}</Heading>
        <Form.Field.Number name="age" />
        <Separator />
        <Heading size="sm">{copy.selection}</Heading>
        <Form.Field.Select name="framework" options={frameworkOptions} />
        <Form.Field.Checkbox name="agree" />
        <Separator />
        <Heading size="sm">{copy.specialized}</Heading>
        <Form.Field.Date name="birthday" />
        <Form.Field.Phone name="phone" />
        <Form.DebugValues title={demoCopy[locale].values} showInProduction />
        <Form.Button.Submit>{demoCopy[locale].submit}</Form.Button.Submit>
        <SubmittedDataPreview data={submitted} />
      </Stack>
    </Form>
  )
}

export function FieldsAllDemoContent({ source }: { source: string }) {
  return (
    <DemoLocaleProvider>
      <FieldsAllShell source={source}>
        <FieldsAllDemo />
      </FieldsAllShell>
    </DemoLocaleProvider>
  )
}
