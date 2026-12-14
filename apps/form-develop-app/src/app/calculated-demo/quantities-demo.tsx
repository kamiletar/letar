'use client'

import { Box, Heading, Stack, Text } from '@chakra-ui/react'
import { Form } from '@letar/forms'
import { useRef, useState } from 'react'

const massUnits = [
  { value: 'kg', label: 'кг', factor: 1000 },
  { value: 'g', label: 'г', factor: 1 },
]

const sizeUnits = [
  { value: 'mm', label: 'мм', factor: 1 },
  { value: 'cm', label: 'см', factor: 10 },
  { value: 'm', label: 'м', factor: 1000 },
]

const initialQuantities = {
  massInput: 1.25,
  massUnit: 'kg',
  grams: 1250,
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

interface MeasureProps {
  name: string
  unitName: string
  baseName: string
  label: string
  unitLabel: string
  units: ReadonlyArray<{ value: string; label: string; factor: number }>
  maxBase: number
  rangeError: string
  precisionError: string
}

function Measure({
  name,
  unitName,
  baseName,
  label,
  unitLabel,
  units,
  maxBase,
  rangeError,
  precisionError,
}: MeasureProps) {
  const [issue, setIssue] = useState('')
  const programmaticInput = useRef<{ value: number | undefined } | null>(null)

  return (
    <Stack gap={2}>
      <Form.Subscribe>
        {(values) => <Form.Field.Number key={String(values[unitName])} name={name} label={label} hideControls />}
      </Form.Subscribe>
      <Form.Field.Select name={unitName} label={unitLabel} options={[...units]} clearable={false} />
      {issue && <Text role="status" color="fg.error">{issue}</Text>}
      <Form.Watch
        field={unitName}
        onChange={(unit, { getFieldValue, setFieldValue }) => {
          const factor = units.find((option) => option.value === unit)?.factor
          if (!factor) { return }
          const canonical = getFieldValue(baseName)
          const display = typeof canonical === 'number' ? canonical / factor : undefined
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
          const unit = getFieldValue(unitName)
          const factor = units.find((option) => option.value === unit)?.factor
          if (typeof amount !== 'number' || !factor) {
            setIssue('')
            setFieldValue(baseName, undefined)
            return
          }
          const base = amount * factor
          const nearest = Math.round(base)
          // Допуск покрывает погрешность двоичного умножения. Дробные граммы и миллиметры остаются ошибкой.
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

const volumeFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 6 })

export function QuantitiesDemo() {
  return (
    <Box asChild>
      <section aria-labelledby="quantity-demo-title">
        <Stack gap={4}>
          <Heading id="quantity-demo-title" size="md">Масса и габариты</Heading>
          <Form initialValue={initialQuantities} onSubmit={() => {}}>
            <Stack gap={4}>
              <Measure
                name="massInput"
                unitName="massUnit"
                baseName="grams"
                label="Масса"
                unitLabel="Единица массы"
                units={massUnits}
                maxBase={10_000_000}
                rangeError="Масса должна быть от 0 до 10 000 кг"
                precisionError="Точность массы — один грамм"
              />
              <Form.Subscribe>
                {(values) => (
                  <output data-testid="mass-grams">
                    {typeof values.grams === 'number' ? `${values.grams} г` : '—'}
                  </output>
                )}
              </Form.Subscribe>
              {[
                { label: 'Длина', name: 'length' },
                { label: 'Ширина', name: 'width' },
                { label: 'Высота', name: 'height' },
              ].map(({ label, name }) => (
                <Measure
                  key={name}
                  name={`${name}Input`}
                  unitName={`${name}Unit`}
                  baseName={`${name}Mm`}
                  label={label}
                  unitLabel={`${label}, единица`}
                  units={sizeUnits}
                  maxBase={100_000}
                  rangeError="Размер должен быть от 0 до 100 м"
                  precisionError="Точность размера — один миллиметр"
                />
              ))}
              <Form.Field.Calculated
                name="liters"
                label="Объём"
                deps={['lengthMm', 'widthMm', 'heightMm']}
                compute={({ lengthMm, widthMm, heightMm }) =>
                  typeof lengthMm === 'number' && typeof widthMm === 'number' && typeof heightMm === 'number'
                    ? lengthMm * widthMm * heightMm / 1_000_000
                    : undefined}
                format={(value) => typeof value === 'number' ? `${volumeFormat.format(value)} л` : '—'}
              />
            </Stack>
          </Form>
        </Stack>
      </section>
    </Box>
  )
}
