'use client'

import { FormGroup, useFormGroup } from '@letar/forms-react'
import { useState } from 'react'

function WorkshopName() {
  const group = useFormGroup()
  return (
    <label>
      Name <input name={`${group?.name ?? 'participant'}.name`} required minLength={2} />
    </label>
  )
}

export function HeadlessWorkshopForm() {
  const [submittedName, setSubmittedName] = useState('')

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        setSubmittedName(String(data.get('participant.name') ?? ''))
      }}
    >
      <FormGroup name="participant">
        <WorkshopName />
      </FormGroup>
      <button type="submit">Register</button>
      <p role="status">{submittedName}</p>
    </form>
  )
}
