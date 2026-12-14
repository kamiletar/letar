'use client'

import { Box, Button, Code, Heading, HStack, Link, Stack, Text } from '@chakra-ui/react'
import { Form, useFormPersistence, useFormRef } from '@letar/forms'
import { useEffect, useRef, useState } from 'react'

const draftKey = 'form-example-automatic-draft'
const storageKey = `form-persistence:${draftKey}`
const emptyDraft = { text: '' }
const visibleFocus = { outline: '2px solid', outlineColor: 'fg', outlineOffset: '2px' }

const source = `const formRef = useFormRef()
const { saveValues, status, failure, retry } = useFormPersistence<{ text: string }>({
  key: 'my-automatic-draft',
  debounceMs: 500,
})

<Form formRef={formRef} initialValue={{ text: '' }}>
  <Form.Field.Textarea name="text" label="Automatic draft text" />
  <Form.Watch
    field="text"
    onChange={(value) => {
      if (typeof value === 'string') saveValues({ text: value })
    }}
  />
  <button
    type="button"
    aria-disabled={status !== 'error' || failure !== 'storage'}
    onClick={() => {
      if (status === 'error' && failure === 'storage') retry()
    }}
  >
    Retry
  </button>
</Form>`

export function AutomaticDraftExample() {
  const formRef = useFormRef()
  const {
    status,
    failure,
    savedAt,
    retry,
    saveValues,
    clearSavedData,
    shouldRestore,
    savedData,
    markRestoreComplete,
    RestoreDialog,
  } = useFormPersistence<{ text: string }>({
    key: draftKey,
    debounceMs: 500,
    dialogTitle: 'Restore automatic draft?',
    dialogDescription: 'This browser has a saved copy of your automatic draft.',
    restoreButtonText: 'Restore',
    discardButtonText: 'Start fresh',
  })
  const ignoredText = useRef<string | null>(null)
  const restoreStorage = useRef<(() => void) | null>(null)
  const [failureArmed, setFailureArmed] = useState(false)
  const [cleared, setCleared] = useState(false)
  const canRetry = status === 'error' && failure === 'storage'

  useEffect(() => () => restoreStorage.current?.(), [])

  useEffect(() => {
    if (!shouldRestore || !savedData || !formRef.current) { return }
    ignoredText.current = savedData.text
    formRef.current.setFieldValue('text', savedData.text)
    markRestoreComplete()
  }, [formRef, markRestoreComplete, savedData, shouldRestore])

  function failNextWrite() {
    if (status !== 'saved' || restoreStorage.current) { return }
    const storage = window.localStorage
    const original = Storage.prototype.setItem
    // Сбой действует только для одного вызова записи черновика этого примера.
    function rejectDraftWrite(this: Storage, key: string, value: string) {
      if (this === storage && key === storageKey) {
        restoreOriginal()
        setFailureArmed(false)
        throw new DOMException('Simulated storage failure', 'QuotaExceededError')
      }
      original.call(this, key, value)
    }
    function restoreOriginal() {
      if (Storage.prototype.setItem === rejectDraftWrite) { Storage.prototype.setItem = original }
      restoreStorage.current = null
    }
    Storage.prototype.setItem = rejectDraftWrite
    restoreStorage.current = restoreOriginal
    setFailureArmed(true)
  }

  function clearDraft() {
    restoreStorage.current?.()
    setFailureArmed(false)
    clearSavedData()
    ignoredText.current = emptyDraft.text
    formRef.current?.setFieldValue('text', emptyDraft.text)
    setCleared(true)
  }

  let message = cleared ? 'Automatic draft cleared.' : ''
  if (status === 'pending') {
    message = 'Waiting to save the draft on this device…'
  } else if (status === 'error') {
    message = failure === 'serialization'
      ? 'Your latest changes could not be saved. Edit the values to try again.'
      : 'Your latest changes were not saved.'
  } else if (status === 'saved' && savedAt !== null) {
    const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(savedAt)
    message = failureArmed ? 'The next automatic draft write will fail.' : `Draft saved on this device at ${time}`
  }

  return (
    <Stack
      asChild
      gap={4}
      borderTopWidth="1px"
      pt={6}
      scrollMarginTop={20}
    >
      <section id="roadmap-draft-status" aria-labelledby="roadmap-draft-status-title">
        <Heading id="roadmap-draft-status-title" size="md">Automatic draft status</Heading>
        <Text color="fg.muted">
          Type a draft, wait for the local save, then choose Fail next write and edit the text again. Retry saves the
          latest edit on this device. Reload to restore it.
        </Text>
        <RestoreDialog />
        <Form formRef={formRef} initialValue={emptyDraft}>
          <Form.Field.Textarea name="text" label="Automatic draft text" rows={3} />
          <Form.Watch
            field="text"
            onChange={(value) => {
              const ignored = ignoredText.current
              ignoredText.current = null
              if (typeof value !== 'string' || value === ignored) { return }
              setCleared(false)
              saveValues({ text: value })
            }}
          />
        </Form>
        <Text role="status" aria-atomic="true" minH="1.5em" color={status === 'error' ? 'fg.error' : 'fg.muted'}>
          {message}
        </Text>
        <HStack flexWrap="wrap" align="start">
          <Button
            type="button"
            variant="outline"
            disabled={status !== 'saved' || failureArmed}
            onClick={failNextWrite}
          >
            Fail next write
          </Button>
          <Button
            type="button"
            variant="outline"
            aria-disabled={!canRetry}
            tabIndex={canRetry ? 0 : -1}
            _focusVisible={visibleFocus}
            onClick={() => {
              if (canRetry) { retry() }
            }}
          >
            Retry
          </Button>
          <Button type="button" variant="outline" onClick={clearDraft}>Clear automatic draft</Button>
        </HStack>
        <Link
          href="https://forms.letar.best/en/docs/guides/persistence#local-draft-status-and-retry"
          target="_blank"
          rel="noopener noreferrer"
        >
          Read the draft status guide
        </Link>
        <Box asChild>
          <details>
            <summary>View automatic draft source</summary>
            <Code asChild whiteSpace="pre-wrap" overflowWrap="anywhere" p={3}>
              <pre>{source}</pre>
            </Code>
          </details>
        </Box>
      </section>
    </Stack>
  )
}
