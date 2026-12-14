'use client'

/**
 * Offline-first формы — реальный `@letar/forms/offline` (useOfflineForm + IndexedDB-очередь
 * через useSyncQueue), не самодельная имитация через navigator.onLine. Библиотека не даёт
 * форсировать offline-статус программно (индикаторы читают настоящий navigator.onLine), поэтому
 * "Simulate Offline" не подделывает статус, а маршрутизирует submit напрямую в ту же очередь
 * (`addAction` из `useSyncQueue` — тот же singleton store, что использует `useOfflineForm`
 * внутри), не дожидаясь настоящего отключения сети.
 */

import { PageH1 } from '@/components/page-h1'
import { Badge, Button, Code, HStack, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { FormOfflineIndicator, FormSyncStatus, useOfflineForm, useSyncQueue } from '@letar/forms/offline'
import { useRef, useState } from 'react'
import { z } from 'zod/v4'
import { useDemoReady } from '../use-demo-ready'

const Schema = z.object({
  title: z
    .string()
    .min(2)
    .meta({ ui: { title: 'Report Title', placeholder: 'Daily inspection report' } }),
  location: z.string().meta({ ui: { title: 'Location', placeholder: 'Warehouse A' } }),
  notes: z.string().meta({ ui: { title: 'Notes', placeholder: 'Additional notes...' } }),
  priority: z.enum(['low', 'medium', 'high']).meta({ ui: { title: 'Priority' } }),
})

type ReportValues = z.infer<typeof Schema>

const ACTION_TYPE = 'CREATE_INSPECTION_REPORT'

const priorityOptions = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

async function acceptDemoReport(data: unknown) {
  await new Promise((resolve) => setTimeout(resolve, 750))
  if (!navigator.onLine) { return { success: false, error: 'Connection lost. The report remains queued.' } }
  if (!Schema.safeParse(data).success) { return { success: false, error: 'The demo report is invalid.' } }
  return { success: true }
}

export default function OfflinePage() {
  const ready = useDemoReady()
  const [simulateOffline, setSimulateOffline] = useState(false)
  const [lastResult, setLastResult] = useState('')
  const processing = useRef(false)
  const { submit, isOffline } = useOfflineForm<ReportValues>({
    actionType: ACTION_TYPE,
    autoSync: false,
    onlineSubmit: acceptDemoReport,
  })
  const { addAction, queue, processQueue, isProcessing, isLoading } = useSyncQueue()
  const effectivelyOffline = simulateOffline || isOffline
  const pendingCount = queue.filter((item) => item.action.type === ACTION_TYPE && item.status === 'PENDING').length

  async function processReports() {
    if (effectivelyOffline || processing.current) { return }
    processing.current = true
    setLastResult('Processing queued reports…')
    try {
      const results = await processQueue(({ payload }) => acceptDemoReport(payload), ACTION_TYPE)
      const confirmed = results.filter(({ success }) => success).length
      const failed = results.length - confirmed
      setLastResult(
        [
          confirmed > 0 ? `Confirmed by the demo: ${confirmed} report${confirmed === 1 ? '' : 's'}.` : '',
          failed > 0
            ? `Could not sync ${failed} report${failed === 1 ? '' : 's'}. ${
              results.find(({ error }) => error)?.error ?? ''
            }`
            : '',
        ].filter(Boolean).join(' ') || 'No queued demo reports were processed.',
      )
    } catch {
      setLastResult('The demo could not finish processing the queue. Try again.')
    } finally {
      processing.current = false
    }
  }

  return (
    <Stack inert={!ready} gap={6}>
      <div>
        <PageH1 size="lg">Offline-First Forms</PageH1>
        <Text color="fg.muted">
          Save a sample report while simulating offline or with the browser disconnected. Turn off the simulation and
          reconnect, then choose Process demo queue. The demo uses the IndexedDB queue from <Code>useOfflineForm</Code>.
        </Text>
      </div>

      <HStack gap={3} flexWrap="wrap">
        <FormOfflineIndicator />
        {simulateOffline && <Badge colorPalette="orange">Simulated offline</Badge>}
        <FormSyncStatus showWhenEmpty />
        <Button size="sm" variant="outline" onClick={() => setSimulateOffline((v) => !v)}>
          {simulateOffline ? 'Stop Simulating Offline' : 'Simulate Offline'}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={effectivelyOffline || isLoading || pendingCount === 0 || isProcessing}
          onClick={processReports}
        >
          Process demo queue
        </Button>
      </HStack>

      <Form
        schema={Schema}
        initialValue={{ title: '', location: '', notes: '', priority: 'medium' }}
        persistence={{ key: 'showcase-inspection-draft', debounceMs: 500 }}
        onSubmit={async (data) => {
          if (simulateOffline) {
            try {
              await addAction({ type: ACTION_TYPE, payload: data })
              setLastResult('Saved locally. Turn off the simulation to process the demo queue.')
            } catch {
              setLastResult('The report could not be saved locally.')
            }
            return
          }
          const result = await submit(Schema.parse(data))
          if (!result.success) {
            setLastResult(result.error ?? 'The demo could not submit the report.')
          } else {
            setLastResult(
              result.queued
                ? 'Saved locally. Reconnect to process the demo queue.'
                : 'Confirmed by the demo: 1 online report.',
            )
          }
        }}
      >
        <Stack gap={4}>
          <Form.Field.String name="title" />
          <Form.Field.String name="location" />
          <Form.Field.Textarea name="notes" />
          <Form.Field.RadioGroup name="priority" options={priorityOptions} orientation="horizontal" />
          <Form.DebugValues showInProduction />
          <Form.Button.Submit disabled={isLoading || isProcessing}>
            {effectivelyOffline ? 'Save Offline' : 'Submit'}
          </Form.Button.Submit>
        </Stack>
      </Form>

      <Text fontSize="sm" color="fg.muted">
        Unsubmitted edits stay in this browser. Refresh, restore, and refresh again: the draft remains available until
        successful submission or explicit discard. File contents are not stored.
      </Text>

      <Text role="status" fontSize="sm">{lastResult}</Text>
      <Text fontSize="sm" color="fg.muted">{pendingCount} demo report(s) waiting to sync.</Text>
    </Stack>
  )
}
