'use client'

import { Button, ChakraProvider, defaultSystem, Heading, HStack, Stack } from '@chakra-ui/react'
import { Form, useDeclarativeForm, useFormStepsContext } from '@letar/forms'
import { type MouseEvent, useEffect, useRef, useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'

const Schema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name.').meta({
    ui: { title: 'First Name', placeholder: 'John' },
  }),
  lastName: z.string().trim().min(1, 'Enter your last name.').meta({
    ui: { title: 'Last Name', placeholder: 'Doe' },
  }),
  email: z
    .string()
    .trim()
    .email('Enter a valid email address.')
    .meta({
      ui: { title: 'Email', placeholder: 'john@example.com' },
    }),
  city: z.string().trim().min(1, 'Enter a city.').meta({
    ui: { title: 'City', placeholder: 'New York' },
  }),
  street: z.string().trim().min(1, 'Enter a street address.').meta({
    ui: { title: 'Street', placeholder: '123 Main St' },
  }),
  newsletter: z.boolean().optional().meta({
    ui: { title: 'Subscribe to newsletter' },
  }),
  language: z.enum(['en', 'ru', 'de', 'fr']).meta({
    ui: { title: 'Preferred Language' },
  }),
})

const stepTitles = ['Contacts', 'Address', 'Preferences'] as const

const languageOptions = [
  { value: 'en', label: 'English' },
  { value: 'ru', label: 'Russian' },
  { value: 'de', label: 'German' },
  { value: 'fr', label: 'French' },
]

function StepProgress() {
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
    <Heading as="h1" size="md" ref={heading} tabIndex={-1}>
      Step {currentStep + 1} of {stepTitles.length} · {stepTitles[currentStep]}
    </Heading>
  )
}

function StepNavigation() {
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
        Back
      </Button>
      {isLastStep
        ? (
          <Form.Subscribe>
            {(_, { isSubmitting }) => (
              <Button type="submit" loading={isSubmitting} disabled={isSubmitting} data-assist-id="multi-step.submit">
                Submit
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
            Next
          </Button>
        )}
    </HStack>
  )
}

export default function MultiStepDemoPage() {
  const [submitted, setSubmitted] = useState<unknown>(null)

  return (
    <ChakraProvider value={defaultSystem}>
      <Form
        schema={Schema}
        initialValue={{
          firstName: '',
          lastName: '',
          email: '',
          city: '',
          street: '',
          newsletter: false,
          language: 'en',
        }}
        onSubmit={(data) => setSubmitted(Schema.parse(data))}
      >
        <Form.Steps animated validateOnNext>
          <StepProgress />
          <Form.Steps.Step title={stepTitles[0]}>
            <Stack gap={4}>
              <Form.Field.String name="firstName" />
              <Form.Field.String name="lastName" />
              <Form.Field.String name="email" />
            </Stack>
          </Form.Steps.Step>

          <Form.Steps.Step title={stepTitles[1]}>
            <Stack gap={4}>
              <Form.Field.String name="city" />
              <Form.Field.String name="street" />
            </Stack>
          </Form.Steps.Step>

          <Form.Steps.Step title={stepTitles[2]}>
            <Stack gap={4}>
              <Form.Field.Checkbox name="newsletter" />
              <Form.Field.Select name="language" options={languageOptions} />
            </Stack>
          </Form.Steps.Step>

          <StepNavigation />
        </Form.Steps>

        <SubmittedDataPreview data={submitted} />
      </Form>
    </ChakraProvider>
  )
}
