'use client'

import { Form } from '@letar/forms-shadcn'
import { useState } from 'react'
import { z } from 'zod/v4'

const schema = z.object({ name: z.string().trim().min(2, 'Enter at least two characters') })

export function ShadcnWorkshopForm() {
  const [submittedName, setSubmittedName] = useState('')

  return (
    <Form schema={schema} initialValue={{ name: '' }} onSubmit={({ name }) => setSubmittedName(name)}>
      <Form.Field.String name="name" label="Name" />
      <Form.Button.Submit>Register</Form.Button.Submit>
      <p role="status">{submittedName}</p>
    </Form>
  )
}
