'use client'

import { ArticleLink } from '@/components/article-link'
import { Box, Button, Code, Heading, HStack, Stack, Tabs, Text } from '@chakra-ui/react'
import { Form, type FormErrorsProps, useDeclarativeForm } from '@letar/forms'
import { useId, useRef, useState } from 'react'
import { z } from 'zod/v4'

const recipients = [
  { id: 'alpha', name: 'Alpha', index: 0 },
  { id: 'beta', name: 'Beta', index: 1 },
] as const
type Recipient = (typeof recipients)[number]

const Schema = z.object({
  recipients: z.array(z.object({ id: z.string(), email: z.string().min(1, 'Email is required') })),
})

const initialValues: z.infer<typeof Schema> = {
  recipients: recipients.map(({ id }) => ({ id, email: '' })),
}

// Пути привязаны к ключам снимка проверки. Перестановка меняет порядок отображения.
const recipientForPath = new Map<string, Recipient>()
for (const recipient of recipients) {
  recipientForPath.set(`recipients[${recipient.index}].email`, recipient)
  recipientForPath.set(`recipients.${recipient.index}.email`, recipient)
}

function RecipientFields() {
  const { form } = useDeclarativeForm()
  const [visibleRecipients, setVisibleRecipients] = useState<readonly Recipient[]>(recipients)
  const [tab, setTab] = useState('review')
  const [focusedRecipient, setFocusedRecipient] = useState<string>()
  const controls = useRef(new Map<Recipient['id'], HTMLInputElement>())
  const onControlMount = useRef<((id: Recipient['id'], control: HTMLInputElement) => void) | null>(null)

  function registerControl(id: Recipient['id'], wrapper: HTMLDivElement | null) {
    const control = wrapper?.querySelector('input')
    if (control) {
      controls.current.set(id, control)
      onControlMount.current?.(id, control)
    } else {
      controls.current.delete(id)
    }
  }

  function waitForControl(id: Recipient['id'], signal: AbortSignal) {
    const visible = controls.current.get(id)
    if (visible?.getClientRects().length) {
      return Promise.resolve(visible)
    }

    return new Promise<HTMLInputElement | null>((resolve) => {
      const finish = (control: HTMLInputElement | null) => {
        clearTimeout(timeout)
        signal.removeEventListener('abort', onAbort)
        if (onControlMount.current === onMount) {
          onControlMount.current = null
        }
        resolve(control)
      }
      const onAbort = () => finish(null)
      const onMount = (mountedId: Recipient['id'], control: HTMLInputElement) => {
        if (mountedId === id) {
          finish(control)
        }
      }
      const timeout = setTimeout(onAbort, 1500)
      onControlMount.current = onMount
      signal.addEventListener('abort', onAbort, { once: true })
      if (signal.aborted) {
        onAbort()
      }
    })
  }

  const resolveFieldNavigation: FormErrorsProps['resolveFieldNavigation'] = (path) => {
    const recipient = recipientForPath.get(path)
    if (!recipient) {
      return undefined
    }

    return async (signal) => {
      setFocusedRecipient(undefined)
      if (!visibleRecipients.some(({ id }) => id === recipient.id)) {
        return false
      }
      const pendingControl = waitForControl(recipient.id, signal)
      setTab('recipients')
      const control = await pendingControl
      if (signal.aborted || !control?.isConnected || control.disabled) {
        return false
      }
      control.scrollIntoView({ block: 'center' })
      control.focus({ preventScroll: true })
      if (document.activeElement !== control) {
        return false
      }
      setFocusedRecipient(recipient.name)
      return true
    }
  }

  return (
    <Stack gap={4}>
      <Form.Errors resolveFieldNavigation={resolveFieldNavigation} />
      <HStack gap={2} flexWrap="wrap">
        <Form.Button.Submit>Check recipients</Form.Button.Submit>
        <Button type="button" variant="outline" onClick={() => setVisibleRecipients((items) => [...items].reverse())}>
          Reverse recipients
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!visibleRecipients.some(({ id }) => id === 'beta')}
          onClick={() => {
            setFocusedRecipient(undefined)
            setVisibleRecipients((items) => items.filter(({ id }) => id !== 'beta'))
          }}
        >
          Remove Beta field
        </Button>
      </HStack>
      <Text>Recipient order: {visibleRecipients.map(({ name }) => name).join(', ')}</Text>
      <form.Subscribe selector={(state: { submissionAttempts: number }) => state.submissionAttempts}>
        {(attempts: number) => <Text>Validation attempts: {attempts}</Text>}
      </form.Subscribe>
      {focusedRecipient && <Text role="status">Focused recipient: {focusedRecipient}</Text>}
      <Tabs.Root value={tab} onValueChange={(event) => setTab(event.value)} lazyMount unmountOnExit>
        <Tabs.List>
          <Tabs.Trigger value="review">Review</Tabs.Trigger>
          <Tabs.Trigger value="recipients">Recipients</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="review">
          <Text>Check the empty form, reverse the recipients, then choose the second error with Enter.</Text>
        </Tabs.Content>
        <Tabs.Content value="recipients">
          <Stack gap={3}>
            {visibleRecipients.map((recipient) => (
              <Box
                key={recipient.id}
                ref={(wrapper: HTMLDivElement | null) => registerControl(recipient.id, wrapper)}
                css={{
                  '& input:focus-visible': {
                    outline: '2px solid',
                    outlineColor: 'blue.focusRing',
                    outlineOffset: '2px',
                  },
                }}
              >
                <Form.Field.String
                  name={`recipients[${recipient.index}].email`}
                  label={`Email for ${recipient.name}`}
                />
              </Box>
            ))}
          </Stack>
        </Tabs.Content>
      </Tabs.Root>
    </Stack>
  )
}

export function ErrorNavigationExample() {
  const headingId = useId()
  const [run, setRun] = useState(0)

  return (
    <Stack asChild scrollMarginTop={20} gap={4}>
      <section id="roadmap-error-navigation" aria-labelledby={headingId}>
        <Heading id={headingId} size="md">Jump from an error to a recipient</Heading>
        <Text color="fg.muted">
          Each error follows its recipient when the rows change order. Remove Beta’s field and select its error to see
          what happens when the validation result outlives the control.
        </Text>
        <Form key={run} schema={Schema} initialValue={initialValues} onSubmit={() => {}}>
          <Stack gap={4}>
            <RecipientFields />
          </Stack>
        </Form>
        <Box>
          <Button type="button" variant="outline" onClick={() => setRun((value) => value + 1)}>Restart example</Button>
        </Box>
        <ArticleLink guidePath="api/form-component#formerrors" label="Error summary API" />
        <details>
          <summary>Source pattern</summary>
          <Code display="block" whiteSpace="pre-wrap" overflowWrap="anywhere" p={3}>
            {`<Form.Errors resolveFieldNavigation={(path) => {
  const recipient = recipientForPath.get(path)
  if (!recipient) return undefined

  return async (signal) => {
    if (!visibleRecipients.some(({ id }) => id === recipient.id)) return false
    const pending = waitForControl(recipient.id, signal)
    setTab('recipients')
    const control = await pending
    if (signal.aborted || !control?.isConnected || control.disabled) return false
    control.scrollIntoView({ block: 'center' })
    control.focus({ preventScroll: true })
    return document.activeElement === control
  }
}} />`}
          </Code>
        </details>
      </section>
    </Stack>
  )
}
