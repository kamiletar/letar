'use client'

import { demoCopy } from '@/lib/demo-copy'
import { Button, Heading, HStack, Stack } from '@chakra-ui/react'
import { Form, useDeclarativeForm, useFormStepsContext } from '@letar/forms'
import { type MouseEvent, useEffect, useRef, useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'
import { DemoLocaleProvider, useDemoLocale } from '../_components/demo-locale'

const stepCopy = {
  en: {
    titles: ['Contacts', 'Address', 'Preferences'] as const,
    progress: (step: number, total: number) => `Step ${step} of ${total}`,
    back: 'Back',
    next: 'Next',
    firstName: 'First name',
    firstNamePlaceholder: 'Anna',
    firstNameError: 'Enter your first name.',
    lastName: 'Last name',
    lastNamePlaceholder: 'Smith',
    lastNameError: 'Enter your last name.',
    email: 'Email',
    emailError: 'Enter a valid email address.',
    city: 'City',
    cityPlaceholder: 'New York',
    cityError: 'Enter a city.',
    street: 'Street',
    streetPlaceholder: '123 Main St',
    streetError: 'Enter a street address.',
    newsletter: 'Subscribe to newsletter',
    language: 'Preferred language',
    languageLabels: { en: 'English', ru: 'Russian', de: 'German', fr: 'French' },
  },
  ru: {
    titles: ['Контакты', 'Адрес', 'Настройки'] as const,
    progress: (step: number, total: number) => `Шаг ${step} из ${total}`,
    back: 'Назад',
    next: 'Далее',
    firstName: 'Имя',
    firstNamePlaceholder: 'Анна',
    firstNameError: 'Введите имя.',
    lastName: 'Фамилия',
    lastNamePlaceholder: 'Иванова',
    lastNameError: 'Введите фамилию.',
    email: 'Электронная почта',
    emailError: 'Введите корректный адрес электронной почты.',
    city: 'Город',
    cityPlaceholder: 'Москва',
    cityError: 'Введите город.',
    street: 'Улица и дом',
    streetPlaceholder: 'ул. Садовая, 12',
    streetError: 'Укажите улицу и номер дома.',
    newsletter: 'Подписаться на рассылку',
    language: 'Язык общения',
    languageLabels: { en: 'Английский', ru: 'Русский', de: 'Немецкий', fr: 'Французский' },
  },
}

const languages = ['en', 'ru', 'de', 'fr'] as const

function makeSchema(copy: (typeof stepCopy)[keyof typeof stepCopy]) {
  return z.object({
    firstName: z.string().trim().min(1, copy.firstNameError).meta({
      ui: { title: copy.firstName, placeholder: copy.firstNamePlaceholder },
    }),
    lastName: z.string().trim().min(1, copy.lastNameError).meta({
      ui: { title: copy.lastName, placeholder: copy.lastNamePlaceholder },
    }),
    email: z.string().trim().email(copy.emailError).meta({
      ui: { title: copy.email, placeholder: 'anna@example.com' },
    }),
    city: z.string().trim().min(1, copy.cityError).meta({
      ui: { title: copy.city, placeholder: copy.cityPlaceholder },
    }),
    street: z.string().trim().min(1, copy.streetError).meta({
      ui: { title: copy.street, placeholder: copy.streetPlaceholder },
    }),
    newsletter: z.boolean().optional().meta({ ui: { title: copy.newsletter } }),
    language: z.enum(languages).meta({ ui: { title: copy.language } }),
  })
}

const schemas = { en: makeSchema(stepCopy.en), ru: makeSchema(stepCopy.ru) }

function StepProgress() {
  const copy = stepCopy[useDemoLocale()]
  const { currentStep } = useFormStepsContext()
  const heading = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(currentStep)

  useEffect(() => {
    if (previousStep.current !== currentStep) {
      previousStep.current = currentStep
      heading.current?.focus()
    }
  }, [currentStep])

  return (
    <Heading asChild size="md">
      <h1 ref={heading} tabIndex={-1}>
        {copy.progress(currentStep + 1, copy.titles.length)} · {copy.titles[currentStep]}
      </h1>
    </Heading>
  )
}

function StepNavigation() {
  const locale = useDemoLocale()
  const copy = stepCopy[locale]
  const { form } = useDeclarativeForm()
  const { currentStep, goToNext, goToPrev, isFirstStep, isLastStep, steps } = useFormStepsContext()
  const [isNavigating, setIsNavigating] = useState(false)

  async function handleNext(event: MouseEvent<HTMLButtonElement>) {
    const formElement = event.currentTarget.form
    setIsNavigating(true)
    try {
      if (await goToNext()) { return }

      const field = steps[currentStep]?.fieldNames.find((name) => form.getFieldMeta(name)?.errors.length)
      if (field) {
        formElement?.querySelector<HTMLElement>(`[data-field-name="${CSS.escape(field)}"]`)?.focus()
      }
    } finally {
      setIsNavigating(false)
    }
  }

  return (
    <HStack>
      <Button
        type="button"
        variant="outline"
        disabled={isFirstStep || isNavigating}
        onClick={goToPrev}
        data-assist-id="multi-step.prev"
      >
        {copy.back}
      </Button>
      {isLastStep
        ? (
          <Form.Subscribe>
            {(_, { isSubmitting }) => (
              <Button type="submit" loading={isSubmitting} disabled={isSubmitting} data-assist-id="multi-step.submit">
                {demoCopy[locale].submit}
              </Button>
            )}
          </Form.Subscribe>
        )
        : (
          <Button
            type="button"
            loading={isNavigating}
            disabled={isNavigating}
            onClick={handleNext}
            data-assist-id="multi-step.next"
          >
            {copy.next}
          </Button>
        )}
    </HStack>
  )
}

function MultiStepDemo() {
  const locale = useDemoLocale()
  const copy = stepCopy[locale]
  const schema = schemas[locale]
  const languageOptions = languages.map((value) => ({ value, label: copy.languageLabels[value] }))
  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <Form
      schema={schema}
      initialValue={{
        firstName: '',
        lastName: '',
        email: '',
        city: '',
        street: '',
        newsletter: false,
        language: locale,
      }}
      onSubmit={(data) => setSubmitted(schema.parse(data))}
    >
      <Form.Steps animated validateOnNext>
        <StepProgress />
        <Form.Steps.Step title={copy.titles[0]}>
          <Stack gap={4}>
            <Form.Field.String name="firstName" />
            <Form.Field.String name="lastName" />
            <Form.Field.String name="email" />
          </Stack>
        </Form.Steps.Step>

        <Form.Steps.Step title={copy.titles[1]}>
          <Stack gap={4}>
            <Form.Field.String name="city" />
            <Form.Field.String name="street" />
          </Stack>
        </Form.Steps.Step>

        <Form.Steps.Step title={copy.titles[2]}>
          <Stack gap={4}>
            <Form.Field.Checkbox name="newsletter" />
            <Form.Field.Select name="language" options={languageOptions} />
          </Stack>
        </Form.Steps.Step>

        <StepNavigation />
      </Form.Steps>

      <SubmittedDataPreview data={submitted} />
    </Form>
  )
}

export default function MultiStepDemoPage() {
  return (
    <DemoLocaleProvider>
      <MultiStepDemo />
    </DemoLocaleProvider>
  )
}
