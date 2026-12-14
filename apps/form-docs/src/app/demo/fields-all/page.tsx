'use client'

import { ChakraProvider, defaultSystem, Heading, Separator, Stack } from '@chakra-ui/react'
import { Form, useDeclarativeForm } from '@letar/forms'
import { type RefObject, useEffect, useRef, useState } from 'react'
import { z } from 'zod/v4'
import { SubmittedDataPreview } from '../_components'

const Schema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').meta({ ui: { title: 'String', placeholder: 'Text input' } }),
  bio: z.string().optional().meta({ ui: { title: 'Textarea', placeholder: 'Multi-line...' } }),
  age: z.number().optional().meta({ ui: { title: 'Number' } }),
  framework: z.string().trim().min(1, 'Choose a framework.').meta({ ui: { title: 'Select' } }),
  agree: z.boolean().optional().meta({ ui: { title: 'Checkbox' } }),
  birthday: z.string().optional().meta({ ui: { title: 'Date' } }),
  phone: z.string().optional().meta({ ui: { title: 'Phone' } }),
})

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

export default function FieldsAllDemoPage() {
  const [submitted, setSubmitted] = useState<unknown>(null)
  const fieldScope = useRef<HTMLDivElement>(null)
  const clearSubmitted = () => setSubmitted(null)

  return (
    <ChakraProvider value={defaultSystem}>
      <Form
        schema={Schema}
        initialValue={{ name: '', bio: '', age: 0, framework: '', agree: false, birthday: '', phone: '' }}
        onSubmit={(data) => setSubmitted(Schema.parse(data))}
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
          <Heading size="sm">Text</Heading>
          <Form.Field.String name="name" />
          <Form.Field.Textarea name="bio" />
          <Separator />
          <Heading size="sm">Number</Heading>
          <Form.Field.Number name="age" />
          <Separator />
          <Heading size="sm">Selection</Heading>
          <Form.Field.Select name="framework" options={frameworkOptions} />
          <Form.Field.Checkbox name="agree" />
          <Separator />
          <Heading size="sm">Date &amp; Specialized</Heading>
          <Form.Field.Date name="birthday" />
          <Form.Field.Phone name="phone" />
          <Form.DebugValues showInProduction />
          <Form.Button.Submit>Submit</Form.Button.Submit>
          <SubmittedDataPreview data={submitted} />
        </Stack>
      </Form>
    </ChakraProvider>
  )
}
