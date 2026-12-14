'use client'

import { Box, Button, Dialog, HStack, Portal, Stack, Tabs, Text } from '@chakra-ui/react'
import { Form, useDeclarativeForm } from '@letar/forms'
import type { FormErrorsProps } from '@letar/forms'
import { useRef, useState } from 'react'
import { z } from 'zod/v4'
import { DemoPageLayout } from '../_components'

const Schema = z.object({
  rows: z.array(z.object({ id: z.string(), email: z.string().email('Введите адрес электронной почты') })),
  meeting: z.string().min(1, 'Укажите дату встречи'),
})

const initialValue: z.infer<typeof Schema> = {
  rows: [{ id: 'alpha', email: '' }, { id: 'beta', email: '' }],
  meeting: '',
}

const rowNames: Record<string, string> = { alpha: 'Альфа', beta: 'Бета' }

function NavigationExample() {
  const { form } = useDeclarativeForm()
  const [tab, setTab] = useState('overview')
  const [step, setStep] = useState(0)
  const [meetingOpen, setMeetingOpen] = useState(false)
  const [rows, setRows] = useState(initialValue.rows)
  const validatedIds = useRef(initialValue.rows.map((row) => row.id))
  const targets = useRef(new Map<string, HTMLElement>())
  const mounted = useRef<((key: string, node: HTMLElement) => void) | null>(null)

  function registerTarget(key: string, node: HTMLElement | null) {
    if (node) {
      targets.current.set(key, node)
      mounted.current?.(key, node)
    } else {
      targets.current.delete(key)
    }
  }

  function waitForTarget(key: string, selector: string, signal: AbortSignal) {
    const findControl = (node: HTMLElement) => node.querySelector<HTMLInputElement>(selector)
    const existing = targets.current.get(key)
    if (existing?.getClientRects().length) { return Promise.resolve(findControl(existing)) }

    return new Promise<HTMLInputElement | null>((resolve) => {
      const finish = (control: HTMLInputElement | null) => {
        clearTimeout(timeout)
        signal.removeEventListener('abort', onAbort)
        if (mounted.current === onMount) { mounted.current = null }
        resolve(control)
      }
      const onAbort = () => finish(null)
      const onMount = (mountedKey: string, node: HTMLElement) => {
        if (mountedKey === key) { finish(findControl(node)) }
      }
      const timeout = setTimeout(onAbort, 1500)
      mounted.current = onMount
      signal.addEventListener('abort', onAbort, { once: true })
      if (signal.aborted) { onAbort() }
    })
  }

  function currentRows() {
    return form.getFieldValue('rows') as typeof initialValue.rows
  }

  function changeRows(next: typeof initialValue.rows) {
    form.setFieldValue('rows', next)
    setRows(next)
  }

  const resolveFieldNavigation: FormErrorsProps['resolveFieldNavigation'] = (path) => {
    const rowIndex = /^rows(?:\[(\d+)\]|\.(\d+))\.email$/.exec(path)
    const rowId = rowIndex ? validatedIds.current[Number(rowIndex[1] ?? rowIndex[2])] : undefined
    const isMeeting = path === 'meeting'
    if (!rowId && !isMeeting) { return undefined }

    return async (signal) => {
      if (rowId && !currentRows().some((row) => row.id === rowId)) { return false }
      const target = waitForTarget(rowId ?? 'meeting', isMeeting ? 'input[type="date"]' : 'input', signal)
      setTab('details')
      setStep(isMeeting ? 1 : 0)
      if (isMeeting) { setMeetingOpen(true) }
      const control = await target
      if (signal.aborted || !control?.isConnected || control.disabled) { return false }
      if (rowId && !currentRows().some((row) => row.id === rowId)) { return false }
      control.scrollIntoView({ block: 'center' })
      control.focus({ preventScroll: true })
      return document.activeElement === control
    }
  }

  return (
    <Stack gap={5}>
      <Form.Errors resolveFieldNavigation={resolveFieldNavigation} />
      <HStack flexWrap="wrap" pos="sticky" top="0" zIndex="1" bg="bg.panel" py={2}>
        <Button
          type="button"
          onClick={() => {
            validatedIds.current = currentRows().map((row) => row.id)
            void form.handleSubmit()
          }}
        >
          Проверить форму
        </Button>
        <Button type="button" variant="outline" onClick={() => changeRows([...currentRows()].reverse())}>
          Поменять строки местами
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => changeRows(currentRows().filter((row) => row.id !== 'beta'))}
        >
          Удалить Бету
        </Button>
      </HStack>
      <Tabs.Root value={tab} onValueChange={(event) => setTab(event.value)} lazyMount unmountOnExit>
        <Tabs.List>
          <Tabs.Trigger value="overview">Обзор</Tabs.Trigger>
          <Tabs.Trigger value="details">Поля заявки</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="overview">
          <Text>Проверьте форму и выберите ошибку, чтобы перейти к полю.</Text>
        </Tabs.Content>
        <Tabs.Content value="details">
          <Form.Steps step={step} onStepChange={setStep} animated>
            <Form.Steps.Indicator />
            <Form.Steps.Step title="Получатели">
              <Stack gap={4}>
                {rows.map(({ id }, index) => (
                  <Box
                    key={id}
                    ref={(node: HTMLDivElement | null) => {
                      registerTarget(id, node)
                    }}
                  >
                    <Form.Field.String name={`rows[${index}].email`} label={`Email, ${rowNames[id]}`} />
                  </Box>
                ))}
              </Stack>
            </Form.Steps.Step>
            <Form.Steps.Step title="Встреча">
              <Dialog.Root
                open={meetingOpen}
                onOpenChange={(event) => setMeetingOpen(event.open)}
                initialFocusEl={() =>
                  targets.current.get('meeting')?.querySelector<HTMLInputElement>('input[type="date"]') ?? null}
              >
                <Dialog.Trigger asChild>
                  <Button type="button">Открыть дату встречи</Button>
                </Dialog.Trigger>
                <Portal>
                  <Dialog.Backdrop />
                  <Dialog.Positioner>
                    <Dialog.Content>
                      <Dialog.Header>
                        <Dialog.Title>Дата встречи</Dialog.Title>
                      </Dialog.Header>
                      <Dialog.Body>
                        <Box
                          ref={(node: HTMLDivElement | null) => {
                            registerTarget('meeting', node)
                          }}
                        >
                          <Form.Field.DateTimePicker name="meeting" label="Встреча" />
                        </Box>
                      </Dialog.Body>
                      <Dialog.Footer>
                        <Dialog.CloseTrigger asChild>
                          <Button type="button">Закрыть</Button>
                        </Dialog.CloseTrigger>
                      </Dialog.Footer>
                    </Dialog.Content>
                  </Dialog.Positioner>
                </Portal>
              </Dialog.Root>
            </Form.Steps.Step>
          </Form.Steps>
        </Tabs.Content>
      </Tabs.Root>
    </Stack>
  )
}

export default function ErrorNavigationDemo() {
  return (
    <DemoPageLayout title="Переход к полю из сводки ошибок">
      <Form schema={Schema} initialValue={initialValue} onSubmit={() => {}}>
        <NavigationExample />
      </Form>
    </DemoPageLayout>
  )
}
