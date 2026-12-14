'use client'

import { Stack } from '@chakra-ui/react'
import { createForm, FormI18nProvider, ScheduleIntervalsField, type ScheduleIntervalsWeek } from '@letar/forms'
import { useState } from 'react'
import { DemoPageLayout, SubmittedDataPreview } from '../_components'

const ScheduleForm = createForm({ extraFields: { ScheduleIntervals: ScheduleIntervalsField } })

const legacy = {
  monday: { open: '01:00', close: '03:00' },
  wednesday: { open: '13:00', close: '14:00' },
  sunday: { open: '22:00', close: '23:00' },
}
type ScheduleFormValue = { hours: typeof legacy | ScheduleIntervalsWeek }
const initialValue: ScheduleFormValue = { hours: legacy }

export default function ScheduleIntervalsDemoPage() {
  const [saved, setSaved] = useState<ScheduleFormValue | null>(null)

  return (
    <DemoPageLayout
      title="Интервалы расписания"
      description="Начальные часы прочитаны из старого формата. Продлите воскресную смену до 02:00 следующего дня, чтобы увидеть конфликт с понедельником."
    >
      <FormI18nProvider locale="ru">
        <ScheduleForm initialValue={initialValue} onSubmit={setSaved}>
          <Stack gap="4" align="start">
            <ScheduleForm.Field.ScheduleIntervals
              name="hours"
              label="График"
              helperText="Перерыв задаётся промежутком между двумя интервалами."
              days={['monday', 'tuesday', 'saturday', 'sunday']}
            />
            <ScheduleForm.Button.Submit>Сохранить график</ScheduleForm.Button.Submit>
          </Stack>
        </ScheduleForm>
      </FormI18nProvider>
      <SubmittedDataPreview data={saved} title="Сохранённый график" />
    </DemoPageLayout>
  )
}
