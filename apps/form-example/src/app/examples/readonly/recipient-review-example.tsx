'use client'

import { Box, Button, Code, Heading, Link, Stack, Text } from '@chakra-ui/react'
import { Form, FormReadOnlyView, useDeclarativeForm, useFormStepsContext } from '@letar/forms'
import { useRef, useState } from 'react'
import { z } from 'zod/v4'
import { useDemoReady } from '../use-demo-ready'

const reviewSchema = z.object({
  recipients: z.array(z.object({
    id: z.string(),
    name: z.string().trim().min(1),
    method: z.enum(['pickup', 'delivery']),
    quantity: z.number(),
    comment: z.string(),
    internalNote: z.string(),
  })).min(1),
  showComment: z.boolean(),
})

type ReviewData = z.infer<typeof reviewSchema>

const initialReview: ReviewData = {
  recipients: [
    {
      id: 'one',
      name: 'Maria',
      method: 'pickup',
      quantity: 0,
      comment: 'After 12:00',
      internalNote: 'internal-only-demo',
    },
    { id: 'two', name: 'Boris', method: 'delivery', quantity: 2, comment: '', internalNote: 'internal-only-demo' },
  ],
  showComment: true,
}

const labels = { name: 'Name', method: 'Method', quantity: 'Quantity', comment: 'Public comment' }
const totalLabels = { quantity: 'Total quantity' }
const visibleFocus = { outline: '2px solid', outlineColor: 'fg', outlineOffset: '2px' }

const source = `const data = {
  name: recipient.name,
  method: recipient.method === 'pickup' ? 'Pickup' : 'Delivery',
  quantity: recipient.quantity,
  ...(showComment ? { comment: recipient.comment.trim() || 'Not specified' } : {}),
}

<FormReadOnlyView data={data} labels={labels} compact />

// Keep the recipient ID independently of its position in the array.
<Button type="button" onClick={() => {
  pendingFocus.current = { id: recipient.id, target: 'edit' }
  goToStep(0)
}}>
  Edit recipient
</Button>`

function projectRecipient(recipient: ReviewData['recipients'][number], showComment: boolean) {
  return {
    name: recipient.name,
    method: recipient.method === 'pickup' ? 'Pickup' : 'Delivery',
    quantity: recipient.quantity,
    ...(showComment ? { comment: recipient.comment.trim() || 'Not specified' } : {}),
  }
}

interface FocusRequest {
  id: string
  target: 'edit' | 'review' | 'heading'
}

function ReviewSteps({
  restarted,
  sent,
  confirm,
}: {
  restarted: boolean
  sent: boolean
  confirm: (send: () => Promise<unknown>) => void
}) {
  const { form } = useDeclarativeForm()
  const { goToStep } = useFormStepsContext()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [issue, setIssue] = useState('')
  const pendingFocus = useRef<FocusRequest | null>(restarted ? { id: 'one', target: 'edit' } : null)

  function focusOnMount(id: string, target: FocusRequest['target'], node: HTMLElement | null) {
    const request = pendingFocus.current
    if (!node || request?.id !== id || request.target !== target) { return }
    requestAnimationFrame(() => {
      if (pendingFocus.current !== request || !node.isConnected) { return }
      node.scrollIntoView({ block: 'center' })
      node.focus({ preventScroll: true })
      pendingFocus.current = null
    })
  }

  function goToReview() {
    const parsed = reviewSchema.safeParse(form.state.values)
    if (!parsed.success) {
      setIssue('Enter a name for each recipient.')
      return
    }

    setIssue('')
    pendingFocus.current = editingId && parsed.data.recipients.some((row) => row.id === editingId)
      ? { id: editingId, target: 'review' }
      : { id: '', target: 'heading' }
    setEditingId(null)
    goToStep(1)
  }

  return (
    <>
      <Form.Steps.Step title="Recipients">
        <Stack gap={4}>
          <Form.Subscribe>
            {(values) =>
              (values as ReviewData).recipients.map((recipient, index) => (
                <Box
                  key={recipient.id}
                  ref={(node: HTMLDivElement | null) =>
                    focusOnMount(recipient.id, 'edit', node?.querySelector('input') ?? null)}
                >
                  <Form.Field.String name={`recipients[${index}].name`} label={`Recipient ${index + 1} name`} />
                </Box>
              ))}
          </Form.Subscribe>
          <Form.Field.Checkbox name="showComment" label="Include public comments in the review" />
          {issue && <Text role="alert">{issue}</Text>}
          <Button type="button" alignSelf="start" onClick={goToReview}>
            {editingId ? 'Back to review' : 'Review recipients'}
          </Button>
        </Stack>
      </Form.Steps.Step>
      <Form.Steps.Step title="Review">
        <Stack gap={4}>
          <Heading
            ref={(node: HTMLHeadingElement | null) => focusOnMount('', 'heading', node)}
            size="sm"
            tabIndex={-1}
          >
            Review your request
          </Heading>
          <Form.Subscribe>
            {(values) => {
              const { recipients, showComment } = values as ReviewData
              const total = recipients.reduce((sum, recipient) => sum + recipient.quantity, 0)
              return (
                <>
                  {recipients.map((recipient, index) => {
                    const titleId = `roadmap-review-recipient-${recipient.id}`
                    return (
                      <Stack key={recipient.id} asChild gap={2} borderWidth="1px" rounded="md" p={3}>
                        <article aria-labelledby={titleId}>
                          <Heading id={titleId} size="sm">Recipient {index + 1}</Heading>
                          <FormReadOnlyView data={projectRecipient(recipient, showComment)} labels={labels} compact />
                          <Button
                            ref={(node: HTMLButtonElement | null) => focusOnMount(recipient.id, 'review', node)}
                            type="button"
                            disabled={sent}
                            variant="outline"
                            alignSelf="start"
                            _focus={visibleFocus}
                            onClick={() => {
                              setEditingId(recipient.id)
                              pendingFocus.current = { id: recipient.id, target: 'edit' }
                              goToStep(0)
                            }}
                          >
                            Edit recipient {index + 1}
                          </Button>
                        </article>
                      </Stack>
                    )
                  })}
                  <Box asChild>
                    <section aria-labelledby="roadmap-review-totals">
                      <Heading id="roadmap-review-totals" size="sm">Request totals</Heading>
                      <FormReadOnlyView data={{ quantity: total }} labels={totalLabels} compact />
                    </section>
                  </Box>
                </>
              )
            }}
          </Form.Subscribe>
          <Button type="button" disabled={sent} alignSelf="start" onClick={() => confirm(() => form.handleSubmit())}>
            Confirm and submit
          </Button>
        </Stack>
      </Form.Steps.Step>
    </>
  )
}

export function RecipientReviewExample() {
  const ready = useDemoReady()
  const [round, setRound] = useState(0)
  const [submissions, setSubmissions] = useState(0)
  const [issue, setIssue] = useState('')
  const phase = useRef<'idle' | 'pending' | 'done'>('idle')

  function confirm(send: () => Promise<unknown>) {
    if (phase.current !== 'idle') { return }
    phase.current = 'pending'
    setIssue('')
    void send().catch(() => {
      setIssue('Could not confirm the request. Review the recipient details and try again.')
    }).finally(() => {
      if (phase.current === 'pending') { phase.current = 'idle' }
    })
  }

  return (
    <Stack asChild gap={4} borderTopWidth="1px" pt={6} scrollMarginTop={20}>
      <section id="roadmap-review-edit" aria-labelledby="roadmap-review-title" inert={!ready}>
        <Heading id="roadmap-review-title" size="md">Review before submission</Heading>
        <Text color="fg.muted">
          Review the two recipient cards, edit each name and return to the same card. Confirm the request once.
        </Text>
        <Text role="status" aria-atomic="true">Submissions: {submissions}</Text>
        {issue && <Text role="alert">{issue}</Text>}
        <Form
          key={round}
          schema={reviewSchema}
          initialValue={initialReview}
          onSubmit={() => {
            if (phase.current !== 'pending') { return }
            phase.current = 'done'
            setSubmissions((previous) => previous + 1)
          }}
        >
          <Form.Steps animated>
            <ReviewSteps restarted={round > 0} sent={submissions > 0} confirm={confirm} />
          </Form.Steps>
        </Form>
        {submissions > 0 && (
          <Button
            type="button"
            variant="outline"
            alignSelf="start"
            onClick={() => {
              phase.current = 'idle'
              setSubmissions(0)
              setRound((previous) => previous + 1)
            }}
          >
            Restart review
          </Button>
        )}
        <Link
          href="https://forms.letar.best/en/docs/guides/readonly-view#review-before-submission"
          target="_blank"
          rel="noopener noreferrer"
        >
          Read the review guide
        </Link>
        <Box asChild>
          <details>
            <summary>View review source</summary>
            <Code asChild whiteSpace="pre-wrap" overflowWrap="anywhere" p={3}>
              <pre>{source}</pre>
            </Code>
          </details>
        </Box>
      </section>
    </Stack>
  )
}
