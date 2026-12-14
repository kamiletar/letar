'use client'

import { Box, Button, Heading, Stack, Text } from '@chakra-ui/react'
import { DependencyInspector, type DependencyInspectorProps } from '@forms-demo/dependency-inspector'
import { Form } from '@letar/forms'
import { useId, useRef, useState } from 'react'
import { z } from 'zod/v4'

const descriptions: DependencyInspectorProps['fields'] = [
  { path: 'routeMode' },
  { path: 'routeDestination', dependencies: [{ kind: 'dependsOn', path: 'routeMode' }] },
  { path: 'routeLabel', dependencies: [{ kind: 'calculated', path: 'routeMode' }] },
  { path: 'dynamicScore', dependencies: [{ kind: 'calculated' }] },
  { path: 'showCode' },
  { path: 'inspectionCode', dependencies: [{ kind: 'when', path: 'showCode' }, { kind: 'when', path: 'missingFlag' }] },
  { path: 'loopA', dependencies: [{ kind: 'calculated', path: 'loopB' }] },
  { path: 'loopB', dependencies: [{ kind: 'calculated', path: 'loopA' }] },
]

const initialValue = { routeMode: 'local', routeDestination: '', showCode: false, inspectionCode: '' }
const schema = z.object({
  routeMode: z.string(),
  routeDestination: z.string(),
  showCode: z.boolean(),
  inspectionCode: z.string().min(1, 'Enter the inspection code.'),
})
const modeOptions = [
  { value: 'local', label: 'Local' },
  { value: 'remote', label: 'Remote' },
]
const routeOptions = [
  { value: 'north', label: 'North' },
  { value: 'south', label: 'South' },
]

export function DependencyInspectorDemo() {
  const headingId = useId()
  const panelId = useId()
  const exampleRef = useRef<HTMLElement>(null)
  const [showInspector, setShowInspector] = useState(false)
  const [accepted, setAccepted] = useState(false)

  function focusSource(path: string): boolean {
    const targets = exampleRef.current?.querySelectorAll<HTMLElement>('[data-field-name]')
    const field = Array.from(targets ?? []).find((element) => element.dataset.fieldName === path)
    if (!field) { return false }

    const selector = 'button, input:not([type="hidden"]), textarea, select, [tabindex]'
    const control = [field, ...field.querySelectorAll<HTMLElement>(selector)].find((element) =>
      element.matches(selector) && element.getClientRects().length > 0
      && !element.matches(':disabled, [aria-disabled="true"], [aria-hidden="true"], [tabindex="-1"]')
    )
    control?.focus()
    return control !== undefined && control.ownerDocument.activeElement === control
  }

  return (
    <Stack asChild minW={0} gap={4} borderTopWidth="1px" pt={6}>
      <section ref={exampleRef} aria-labelledby={headingId}>
        <Heading id={headingId} size="md">Dependency inspector example</Heading>
        <Text color="fg.muted">
          Open the inspector to explore declared paths. The sample cycle is included in the report. Check the
          configuration with the inspection code hidden to see a validation error.
        </Text>
        <Button
          type="button"
          variant="outline"
          alignSelf="start"
          aria-expanded={showInspector}
          aria-controls={panelId}
          onClick={() => setShowInspector((previous) => !previous)}
        >
          {showInspector ? 'Hide dependencies' : 'Show dependencies'}
        </Button>
        <Box id={panelId} minW={0}>
          {showInspector && <DependencyInspector fields={descriptions} focusSource={focusSource} />}
        </Box>
        <Form initialValue={initialValue} schema={schema} validateOn="submit" onSubmit={() => setAccepted(true)}>
          <Stack gap={3}>
            <Form.Field.Select name="routeMode" label="Routing mode" options={modeOptions} clearable={false} />
            <Form.Field.Select
              name="routeDestination"
              label="Destination"
              dependsOn="routeMode"
              options={routeOptions}
            />
            <Form.Field.Calculated
              name="routeLabel"
              label="Routing preview"
              deps={['routeMode']}
              compute={({ routeMode }) => routeMode === 'remote' ? 'Remote handoff' : 'Local handoff'}
            />
            <Form.Field.Calculated
              name="dynamicScore"
              label="Automatic preview"
              compute={({ routeDestination }) => routeDestination ? 'Destination selected' : 'Choose a destination'}
            />
            <Form.Field.Checkbox name="showCode" label="Show inspection code" />
            <Form.When field="showCode" is={true} fallback={<Form.Errors title="A required field is hidden" />}>
              <Form.Field.String name="inspectionCode" label="Inspection code" />
              <Form.Errors title="Review the configuration" />
            </Form.When>
            <Box>
              <Form.Button.Submit>Check configuration</Form.Button.Submit>
            </Box>
          </Stack>
        </Form>
        <Text role="status">{accepted ? 'Configuration accepted.' : ''}</Text>
      </section>
    </Stack>
  )
}
