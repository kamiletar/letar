'use client'

import { ArticleLink } from '@/components/article-link'
import { Button, Code, Heading, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useRef, useState } from 'react'

const massUnits = [
  { value: 'kg', label: 'kg', factor: 1000 },
  { value: 'g', label: 'g', factor: 1 },
]
const sizeUnits = [
  { value: 'mm', label: 'mm', factor: 1 },
  { value: 'cm', label: 'cm', factor: 10 },
  { value: 'm', label: 'm', factor: 1000 },
]

const initialQuantities = {
  massInput: undefined as number | undefined,
  massUnit: 'kg',
  grams: undefined as number | undefined,
  lengthInput: 100,
  lengthUnit: 'mm',
  lengthMm: 100,
  widthInput: 20,
  widthUnit: 'cm',
  widthMm: 200,
  heightInput: 0.3,
  heightUnit: 'm',
  heightMm: 300,
}

const dimensions = [
  { label: 'Length', name: 'length' },
  { label: 'Width', name: 'width' },
  { label: 'Height', name: 'height' },
]
const volumeFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 })
const focus = { outline: '2px solid', outlineColor: 'fg', outlineOffset: '2px' }

const source = `import { Form } from '@letar/forms'

export function BoxVolume() {
  return (
    <Form.Field.Calculated
      name="liters"
      label="Volume"
      deps={['lengthMm', 'widthMm', 'heightMm']}
      compute={({ lengthMm, widthMm, heightMm }) =>
        typeof lengthMm === 'number' && typeof widthMm === 'number' && typeof heightMm === 'number'
          ? lengthMm * widthMm * heightMm / 1_000_000
          : undefined}
    />
  )
}`

interface QuantityInputProps {
  name: string
  unitName: string
  baseName: string
  label: string
  units: typeof massUnits
  maxBase: number
  rangeError: string
  precisionError: string
}

function QuantityInput({
  name,
  unitName,
  baseName,
  label,
  units,
  maxBase,
  rangeError,
  precisionError,
}: QuantityInputProps) {
  const [issue, setIssue] = useState('')
  const programmaticInput = useRef<{ value: number | undefined } | null>(null)

  return (
    <Stack gap={2}>
      <Form.Subscribe>
        {(values) => <Form.Field.Number key={String(values[unitName])} name={name} label={label} hideControls />}
      </Form.Subscribe>
      <Form.Field.Select name={unitName} label={label + ' unit'} options={units} clearable={false} />
      {issue && <Text role="status" color="fg.error">{issue}</Text>}
      <Form.Watch
        field={unitName}
        onChange={(unit, { getFieldValue, setFieldValue }) => {
          const factor = units.find((option) => option.value === unit)?.factor
          if (!factor) { return }
          const base = getFieldValue(baseName)
          const display = typeof base === 'number' ? base / factor : undefined
          setIssue('')
          if (!Object.is(display, getFieldValue(name))) {
            programmaticInput.current = { value: display }
            setFieldValue(name, display)
          }
        }}
      />
      <Form.Watch
        field={name}
        onChange={(amount, { getFieldValue, setFieldValue }) => {
          const programmatic = programmaticInput.current
          programmaticInput.current = null
          if (programmatic && Object.is(amount, programmatic.value)) { return }
          const factor = units.find((option) => option.value === getFieldValue(unitName))?.factor
          if (typeof amount !== 'number' || !factor) {
            setIssue('')
            setFieldValue(baseName, undefined)
            return
          }

          const base = amount * factor
          const nearest = Math.round(base)
          // Допуск компенсирует погрешность умножения, сохраняя проверку целой точности базы.
          const tolerance = 2 * Number.EPSILON * Math.max(1, Math.abs(base))
          const invalid = !Number.isFinite(base) || base < 0 || base > maxBase
            ? rangeError
            : Math.abs(base - nearest) > tolerance
            ? precisionError
            : ''
          setIssue(invalid)
          setFieldValue(baseName, invalid ? undefined : nearest)
        }}
      />
    </Stack>
  )
}

function computeVolume({ lengthMm, widthMm, heightMm }: Record<string, unknown>) {
  return typeof lengthMm === 'number' && typeof widthMm === 'number' && typeof heightMm === 'number'
    ? lengthMm * widthMm * heightMm / 1_000_000
    : undefined
}

function formatVolume(value: unknown) {
  return typeof value === 'number' ? volumeFormat.format(value) + ' L' : '—'
}

function formatBase(value: unknown, unit: string) {
  return typeof value === 'number' ? value + ' ' + unit : '—'
}

export function QuantityExample({ ready }: { ready: boolean }) {
  const [attempt, setAttempt] = useState(0)
  const [checked, setChecked] = useState('')

  function startOver() {
    setAttempt((current) => current + 1)
    setChecked('')
  }

  function checkQuantities(values: Record<string, unknown>) {
    setChecked([
      'Mass: ' + formatBase(values.grams, 'g'),
      'Length: ' + formatBase(values.lengthMm, 'mm'),
      'Width: ' + formatBase(values.widthMm, 'mm'),
      'Height: ' + formatBase(values.heightMm, 'mm'),
      'Volume: ' + formatVolume(computeVolume(values)),
    ].join('\n'))
  }

  return (
    <Stack asChild gap={4} borderTopWidth="1px" pt={6} scrollMarginTop={20}>
      <section id="roadmap-quantity" aria-labelledby="roadmap-quantity-title" inert={!ready}>
        <Heading id="roadmap-quantity-title" size="md">Quantities and unit switching</Heading>
        <Text color="fg.muted">
          Enter 1.25 kg and switch to grams and back. Change the units for each side of the box. Choose Check quantities
          to see the stored values and volume. The check runs on this page.
        </Text>
        <Form key={attempt} initialValue={initialQuantities} onSubmit={checkQuantities}>
          <Stack gap={4}>
            <QuantityInput
              name="massInput"
              unitName="massUnit"
              baseName="grams"
              label="Mass"
              units={massUnits}
              maxBase={10_000_000}
              rangeError="Mass must be between 0 and 10,000 kg."
              precisionError="Mass must be a whole number of grams."
            />
            <Form.Subscribe>
              {(values) => (
                <Text color="fg.muted">
                  Stored mass{' '}
                  <Code asChild>
                    <output aria-label="Stored mass">{formatBase(values.grams, 'g')}</output>
                  </Code>
                </Text>
              )}
            </Form.Subscribe>
            {dimensions.map(({ name, label }) => (
              <QuantityInput
                key={name}
                name={name + 'Input'}
                unitName={name + 'Unit'}
                baseName={name + 'Mm'}
                label={label}
                units={sizeUnits}
                maxBase={100_000}
                rangeError="A dimension must be between 0 and 100 m."
                precisionError="A dimension must be a whole number of millimetres."
              />
            ))}
            <Form.Field.Calculated
              name="liters"
              label="Volume"
              deps={['lengthMm', 'widthMm', 'heightMm']}
              compute={computeVolume}
              format={formatVolume}
            />
            <Button type="submit" alignSelf="start" _focus={focus}>Check quantities</Button>
          </Stack>
        </Form>
        <Code asChild display="block" whiteSpace="pre-wrap" overflowWrap="anywhere">
          <output aria-label="Checked quantities">{checked}</output>
        </Code>
        <Button type="button" variant="outline" alignSelf="start" _focus={focus} onClick={startOver}>Start over</Button>
        <ArticleLink guidePath="fields/number#quantity" label="Read the unit switching guide" />
        <details>
          <summary>View quantities source</summary>
          <Code asChild display="block" whiteSpace="pre-wrap" overflowWrap="anywhere" p={3}>
            <pre>{source}</pre>
          </Code>
        </details>
      </section>
    </Stack>
  )
}
