import { type Locale, type PlaygroundField, schemaCode } from './playground'

export function generateForm(fields: PlaygroundField[], locale: Locale): string {
  const ru = locale === 'ru'
  const initialValue = JSON.stringify(Object.fromEntries(fields.map(({ name }) => [name, ''])), null, 2)
  const controls = fields.map(({ name }) => `              <Form.Field.String name={${JSON.stringify(name)}} />`).join(
    '\n',
  )
  const submitLabel = JSON.stringify(ru ? 'Проверить' : 'Validate')
  const submittedLabel = JSON.stringify(ru ? 'Проверка пройдена' : 'Validation passed')

  return `'use client'

import { Box, ChakraProvider, defaultSystem, Stack } from '@chakra-ui/react'
import { Form, FormI18nProvider } from '@letar/forms'
import { useState } from 'react'
import { z } from 'zod/v4'

const schema = ${schemaCode(fields, locale)}
const initialValue = ${initialValue}

export function PlaygroundForm() {
  const [submitted, setSubmitted] = useState(false)

  return (
    <ChakraProvider value={defaultSystem}>
      <FormI18nProvider locale="${locale}">
        <Box onChange={() => setSubmitted(false)}>
          <Form schema={schema} initialValue={initialValue} onSubmit={() => setSubmitted(true)}>
            <Stack gap="4">
${controls}
              <Form.Button.Submit>{${submitLabel}}</Form.Button.Submit>
              <p role="status">{submitted ? ${submittedLabel} : ''}</p>
            </Stack>
          </Form>
        </Box>
      </FormI18nProvider>
    </ChakraProvider>
  )
}
`
}
