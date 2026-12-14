'use client'

import { ArticleLink } from '@/components/article-link'
import { Button, Code, Heading, Stack, Text } from '@chakra-ui/react'
import { createForm, FormI18nProvider, ScheduleIntervalsField, type ScheduleIntervalsWeek } from '@letar/forms'
import { useState } from 'react'

const ScheduleForm = createForm({ extraFields: { ScheduleIntervals: ScheduleIntervalsField } })
const legacy = {
  monday: { open: '01:00', close: '03:00' },
  tuesday: null,
  wednesday: { open: '13:00', close: '14:00' },
  saturday: null,
  sunday: { open: '22:00', close: '23:00' },
}
type ScheduleValue = { hours: typeof legacy | ScheduleIntervalsWeek }
const initialValue: ScheduleValue = { hours: legacy }
const visibleDays = ['monday', 'tuesday', 'saturday', 'sunday'] as const

const source = `import { createForm, ScheduleIntervalsField, type ScheduleIntervalsWeek } from '@letar/forms'
import { useState } from 'react'

const ScheduleForm = createForm({ extraFields: { ScheduleIntervals: ScheduleIntervalsField } })
const legacy = {
  monday: { open: '01:00', close: '03:00' },
  tuesday: null,
  wednesday: { open: '13:00', close: '14:00' },
  saturday: null,
  sunday: { open: '22:00', close: '23:00' },
}
type ScheduleValue = { hours: typeof legacy | ScheduleIntervalsWeek }
const initialValue: ScheduleValue = { hours: legacy }

export function ScheduleExample() {
  const [saved, setSaved] = useState<ScheduleValue | null>(null)

  return (
    <>
      <ScheduleForm initialValue={initialValue} onSubmit={setSaved}>
        <ScheduleForm.Field.ScheduleIntervals
          name="hours"
          label="Hours"
          days={['monday', 'tuesday', 'saturday', 'sunday']}
        />
        <ScheduleForm.Button.Submit>Save schedule</ScheduleForm.Button.Submit>
      </ScheduleForm>
      {saved && <pre>{JSON.stringify(saved, null, 2)}</pre>}
    </>
  )
}`

export function ScheduleIntervalsExample({ ready }: { ready: boolean }) {
  const [attempt, setAttempt] = useState(0)
  const [saved, setSaved] = useState<ScheduleValue | null>(null)

  return (
    <Stack asChild minW="0" gap={4} borderTopWidth="1px" pt={6} scrollMarginTop={20}>
      <section id="roadmap-schedule-intervals" aria-labelledby="schedule-intervals-title" inert={!ready}>
        <Heading id="schedule-intervals-title" size="md">Schedule with breaks and overnight shifts</Heading>
        <Text color="fg.muted">
          This example starts with an older weekly schedule. Save it as is to see the original values, including
          Wednesday’s 13:00–14:00 shift. The first edit converts the full week to intervals.
        </Text>
        <Stack as="ol" gap={2} paddingStart={5} listStyleType="decimal" color="fg.muted">
          <li>
            On Sunday, select Ends next day and set the end to 02:00. The shift overlaps Monday’s 01:00–03:00 shift.
            Change Monday’s start to 02:00 to resolve the conflict.
          </li>
          <li>
            Choose Copy Monday to visible weekdays. Tuesday picks up Monday’s hours. Then set Tuesday to 09:00–12:00 and
            use Add interval to enter 13:00–18:00.
          </li>
          <li>
            Choose All day for Saturday and save. Check the two Tuesday intervals, the overnight Sunday shift, and
            Wednesday’s original hours in the result.
          </li>
        </Stack>
        <FormI18nProvider locale="en">
          <ScheduleForm key={attempt} initialValue={initialValue} onSubmit={setSaved}>
            <Stack gap={4} minW="0" align="start">
              <ScheduleForm.Field.ScheduleIntervals name="hours" label="Hours" days={visibleDays} />
              <ScheduleForm.Watch field="hours" onChange={() => setSaved(null)} />
              <Button type="submit" _focus={{ outline: '2px solid', outlineColor: 'fg', outlineOffset: '2px' }}>
                Save schedule
              </Button>
            </Stack>
          </ScheduleForm>
        </FormI18nProvider>
        <Button
          type="button"
          variant="outline"
          alignSelf="start"
          onClick={() => {
            setAttempt((current) => current + 1)
            setSaved(null)
          }}
        >
          Start over
        </Button>
        <Text role="status" color="fg.muted">
          {saved ? 'Schedule saved for this example.' : 'The schedule is checked on this page.'}
        </Text>
        {saved && (
          <Stack asChild gap={2}>
            <section aria-labelledby="saved-schedule-intervals">
              <Heading id="saved-schedule-intervals" size="sm">Saved schedule</Heading>
              <Text color="fg.muted">In the interval format, each time is the number of minutes after midnight.</Text>
              <Code asChild display="block" whiteSpace="pre-wrap" overflowWrap="anywhere" p={3}>
                <pre>{JSON.stringify(saved, null, 2)}</pre>
              </Code>
            </section>
          </Stack>
        )}
        <ArticleLink guidePath="fields/specialized#schedule-intervals" label="Read the schedule intervals guide" />
        <details>
          <summary>View schedule intervals source</summary>
          <Code asChild display="block" whiteSpace="pre-wrap" overflowWrap="anywhere" p={3}>
            <pre>{source}</pre>
          </Code>
        </details>
      </section>
    </Stack>
  )
}
