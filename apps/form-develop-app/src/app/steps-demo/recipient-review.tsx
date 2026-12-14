'use client'

import { Box, Button, Heading, Stack, Text } from '@chakra-ui/react'
import { Form, FormReadOnlyView, useDeclarativeForm, useFormStepsContext } from '@letar/forms'
import { useRef, useState } from 'react'
import { z } from 'zod/v4'
import { projectRecipient, recipientLabels } from './recipient-projection'

const ReviewSchema = z.object({
  recipients: z.array(z.object({
    id: z.string(),
    name: z.string().trim().min(1, 'Введите имя каждого получателя'),
    method: z.enum(['pickup', 'delivery']),
    amount: z.number(),
    comment: z.string(),
  })).min(1, 'Добавьте получателя'),
  showComment: z.boolean(),
})

type ReviewData = z.infer<typeof ReviewSchema>

const initialReview: ReviewData = {
  recipients: [
    { id: 'one', name: 'Мария', method: 'pickup', amount: 0, comment: 'После 12:00' },
    { id: 'two', name: 'Борис', method: 'delivery', amount: 2, comment: '' },
  ],
  showComment: true,
}

interface FocusRequest {
  rowId: string
  location: 'edit' | 'review' | 'heading'
}

function ReviewSteps({ onConfirm, sent }: { onConfirm: (submit: () => Promise<unknown>) => void; sent: boolean }) {
  const { form } = useDeclarativeForm()
  const { goToStep } = useFormStepsContext()
  const [issue, setIssue] = useState('')
  const editedRow = useRef<string | null>(null)
  const pendingFocus = useRef<FocusRequest | null>(null)

  function focusOnMount(location: FocusRequest['location'], rowId: string, element: HTMLElement | null) {
    const request = pendingFocus.current
    if (!element || request?.rowId !== rowId || request.location !== location) { return }
    requestAnimationFrame(() => {
      if (pendingFocus.current !== request || !element.isConnected) { return }
      element.scrollIntoView({ block: 'center' })
      element.focus({ preventScroll: true })
      pendingFocus.current = null
    })
  }

  function goToReview() {
    const parsed = ReviewSchema.safeParse(form.state.values)
    if (!parsed.success) {
      setIssue('Проверьте данные получателей')
      return
    }

    setIssue('')
    const id = editedRow.current
    pendingFocus.current = id && parsed.data.recipients.some((row) => row.id === id)
      ? { rowId: id, location: 'review' }
      : { rowId: '', location: 'heading' }
    goToStep(1)
  }

  return (
    <>
      <Form.Steps.Step title="Получатели">
        <Stack gap={4}>
          <Form.Subscribe>
            {(values) => {
              const { recipients } = values as ReviewData
              return recipients.map((row, index) => (
                <Box key={row.id}>
                  <Stack gap={2}>
                    <Box
                      ref={(node: HTMLDivElement | null) =>
                        focusOnMount('edit', row.id, node?.querySelector('input') ?? null)}
                    >
                      <Form.Field.String name={`recipients[${index}].name`} label={`Имя получателя ${index + 1}`} />
                    </Box>
                    {recipients.length > 1 && (
                      <Button
                        type="button"
                        variant="outline"
                        alignSelf="start"
                        onClick={() =>
                          form.setFieldValue('recipients', recipients.filter((item) => item.id !== row.id))}
                      >
                        Удалить получателя {index + 1}
                      </Button>
                    )}
                  </Stack>
                </Box>
              ))
            }}
          </Form.Subscribe>
          <Form.Field.Checkbox name="showComment" label="Показывать комментарий" />
          {issue && <Text role="status">{issue}</Text>}
          <Button type="button" onClick={goToReview}>К проверке</Button>
        </Stack>
      </Form.Steps.Step>
      <Form.Steps.Step title="Проверка">
        <Stack gap={4}>
          <Heading
            ref={(node: HTMLHeadingElement | null) => focusOnMount('heading', '', node)}
            size="sm"
            tabIndex={-1}
          >
            Подтверждение
          </Heading>
          <Form.Subscribe>
            {(values) => {
              const { recipients, showComment } = values as ReviewData
              return recipients.map((row, index) => (
                <Stack key={row.id} gap={2} borderWidth="1px" rounded="md" p={3}>
                  <Text fontWeight="semibold">Получатель {index + 1}</Text>
                  <FormReadOnlyView data={projectRecipient(row, showComment)} labels={recipientLabels} compact />
                  <Button
                    ref={(node: HTMLButtonElement | null) => focusOnMount('review', row.id, node)}
                    type="button"
                    variant="outline"
                    disabled={sent}
                    onClick={() => {
                      editedRow.current = row.id
                      pendingFocus.current = { rowId: row.id, location: 'edit' }
                      goToStep(0)
                    }}
                  >
                    Изменить получателя {index + 1}
                  </Button>
                </Stack>
              ))
            }}
          </Form.Subscribe>
          <Button
            type="button"
            disabled={sent}
            onClick={() => onConfirm(() => form.handleSubmit())}
          >
            Подтвердить и отправить
          </Button>
        </Stack>
      </Form.Steps.Step>
    </>
  )
}

export function RecipientReview() {
  const [submissions, setSubmissions] = useState(0)
  const confirmed = useRef(false)

  function confirm(submit: () => Promise<unknown>) {
    if (confirmed.current || submissions > 0) { return }
    confirmed.current = true
    void submit().finally(() => {
      confirmed.current = false
    })
  }

  return (
    <Box asChild>
      <section aria-labelledby="recipient-review-heading">
        <Stack gap={4}>
          <Heading id="recipient-review-heading" size="md">Проверка данных перед отправкой</Heading>
          <Text role="status">Отправок: {submissions}</Text>
          <Form
            schema={ReviewSchema}
            initialValue={initialReview}
            onSubmit={() => {
              if (confirmed.current) { setSubmissions((count) => count + 1) }
            }}
          >
            <Form.Steps animated>
              <ReviewSteps onConfirm={confirm} sent={submissions > 0} />
            </Form.Steps>
          </Form>
        </Stack>
      </section>
    </Box>
  )
}
