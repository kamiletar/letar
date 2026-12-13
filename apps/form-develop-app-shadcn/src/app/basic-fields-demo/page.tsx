'use client'

import { useState } from 'react'

import { DemoPageLayout, SubmittedDataPreview } from '../_components'
import { DemoAppForm } from '../_components/demo-form'

interface BasicFieldsValues {
  name: string
  bio: string
  portions: number
  password: string
  agree: boolean
  notifications: boolean
}

const defaultValues: BasicFieldsValues = {
  name: '',
  bio: '',
  portions: 1,
  password: '',
  agree: false,
  notifications: true,
}

export default function BasicFieldsDemoPage() {
  const [submitted, setSubmitted] = useState<BasicFieldsValues | null>(null)

  return (
    <DemoPageLayout
      title="Базовые поля"
      description="String, Textarea, Number, Password, Checkbox, Switch"
    >
      <DemoAppForm initialValue={defaultValues} onSubmit={setSubmitted} className="space-y-6">
        <DemoAppForm.Field.String name="name" label="Имя" placeholder="Введите имя" required />
        <DemoAppForm.Field.Textarea name="bio" label="О себе" rows={3} />
        <DemoAppForm.Field.Number name="portions" label="Порции" min={1} max={10} step={1} />
        <DemoAppForm.Field.Password name="password" label="Пароль" />
        <DemoAppForm.Field.Checkbox name="agree" label="Согласен с условиями" />
        <DemoAppForm.Field.Switch name="notifications" label="Уведомления" />
        <DemoAppForm.Button.Submit>Отправить</DemoAppForm.Button.Submit>
      </DemoAppForm>

      <SubmittedDataPreview data={submitted} />
    </DemoPageLayout>
  )
}
