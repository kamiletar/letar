'use client'

/**
 * Полный каталог всех типов полей @letar/forms.
 * Показывает поля по категориям.
 * Статья: https://forms.letar.best/en/docs/fields
 */

import { PageH1 } from '@/components/page-h1'
import { Box, Button, Flex, Heading, Input, Link, Separator, Stack, Text } from '@chakra-ui/react'
import { createForm } from '@letar/forms'
import { FieldRichText } from '@letar/forms/rich-text'
import { type ReactNode, useState } from 'react'

import {
  catalogFields,
  cityByCountry,
  citySuggestions,
  countryOptions,
  createInitialValues,
  featureOptions,
  type FieldGroup,
  fieldGroups,
  fieldIndex,
  type FieldName,
  fieldsByGroup,
  frameworkOptions,
  listboxOptions,
  nativeSelectOptions,
  planOptions,
  previewValues,
  Schema,
  searchOptions,
  sizeOptions,
  tierOptions,
} from './catalog'

const Form = createForm({ extraFields: { RichText: FieldRichText } })

function FieldGroupHeading({ group }: { group: keyof typeof fieldGroups }) {
  return (
    <Stack gap={1} align="start">
      <Heading id={group} size="sm" tabIndex={-1} scrollMarginTop="4">
        {fieldGroups[group]}
      </Heading>
      <Link tabIndex={0} href="#field-groups" colorPalette="blue" fontSize="sm">Back to field groups</Link>
    </Stack>
  )
}

function ValuesPreview({ group }: { group?: FieldGroup }) {
  const fields = group ? Object.keys(fieldsByGroup[group]) : catalogFields
  return (
    <Box asChild borderWidth="1px" borderColor="border.muted" borderRadius="md" bg="bg.subtle" p={3}>
      <details>
        <Box asChild cursor="pointer" fontWeight="medium">
          <summary>{group ? `Group values · ${fieldGroups[group]}` : 'All form values'}</summary>
        </Box>
        <Form.Subscribe>
          {(values) => (
            <Box asChild fontSize="sm" mt={2} maxH="40" overflow="auto" whiteSpace="pre-wrap" wordBreak="break-word">
              <pre>{previewValues(values, fields)}</pre>
            </Box>
          )}
        </Form.Subscribe>
      </details>
    </Box>
  )
}

function FieldExample({ name, children }: { name: FieldName; children: ReactNode }) {
  return <Box id={`field-${name}`} tabIndex={-1} scrollMarginTop="4">{children}</Box>
}

function FieldSearch() {
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()
  const results = term ? fieldIndex.filter(({ label, api }) => `${label} ${api}`.toLowerCase().includes(term)) : []

  return (
    <Stack gap={2}>
      <label htmlFor="field-search">Search fields</label>
      <Flex gap={2}>
        <Input
          id="field-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Currency, Slider…"
        />
        <Button
          type="button"
          variant="outline"
          disabled={!query}
          onClick={() => {
            setQuery('')
            document.getElementById('field-search')?.focus()
          }}
        >
          Clear search
        </Button>
      </Flex>
      {term && (
        <Text role="status" color="fg.muted">
          {results.length === 0 ? 'No matching fields' : `${results.length} matching fields`}
        </Text>
      )}
      {results.length > 0 && (
        <Stack asChild gap={1} pl={5}>
          <ul>
            {results.map(({ id, label, group }) => (
              <li key={id}>
                <Link
                  colorPalette="blue"
                  tabIndex={0}
                  href={`#${id}`}
                  onClick={(event) => {
                    if (
                      event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey
                      || event.altKey
                    ) { return }
                    const wrapper = document.getElementById(id)
                    if (!wrapper) { return }

                    // Нативный переход по якорю в Firefox может забрать фокус у поля после focus().
                    event.preventDefault()
                    const hash = event.currentTarget.hash
                    if (window.location.hash !== hash) { window.history.pushState(null, '', hash) }
                    const control = wrapper.querySelector<HTMLElement>(
                      'input:not([type="hidden"]):not([tabindex="-1"]), textarea, select, [contenteditable="true"], button:not([tabindex="-1"])',
                    )
                    wrapper.scrollIntoView({ block: 'start' })
                    const target = control ?? wrapper
                    target.focus({ preventScroll: true })
                  }}
                >
                  {label}{' '}
                  <Text asChild color="fg.muted" fontSize="sm">
                    <span>· {group}</span>
                  </Text>
                </Link>
              </li>
            ))}
          </ul>
        </Stack>
      )}
    </Stack>
  )
}

export default function AllFieldsPage() {
  return (
    <Stack gap={6}>
      <div>
        <PageH1 size="lg">All Field Types</PageH1>
        <Text color="fg.muted">
          Explore text, number, selection and date inputs. Change a field and inspect the form values below.
        </Text>
      </div>

      <Stack asChild gap={2}>
        <nav aria-label="Field groups" id="field-groups" tabIndex={-1}>
          <Heading size="sm">Field groups</Heading>
          <Flex gapX={4} gapY={2} wrap="wrap">
            {Object.entries(fieldGroups).map(([id, title]) => (
              <Link key={id} tabIndex={0} href={`#${id}`} colorPalette="blue" fontSize="sm">{title}</Link>
            ))}
          </Flex>
        </nav>
      </Stack>

      <FieldSearch />

      <Form
        schema={Schema}
        initialValue={createInitialValues()}
        onSubmit={async (data) => alert(previewValues(data, catalogFields))}
      >
        <Stack gap={4}>
          {/* === ТЕКСТОВЫЕ (8) === */}
          <FieldGroupHeading group="text-fields" />
          <ValuesPreview group="text-fields" />
          <FieldExample name="name">
            <Form.Field.String name="name" />
          </FieldExample>
          <FieldExample name="bio">
            <Form.Field.Textarea name="bio" />
          </FieldExample>
          <FieldExample name="password">
            <Form.Field.Password name="password" />
          </FieldExample>
          <FieldExample name="securePassword">
            <Form.Field.PasswordStrength name="securePassword" />
          </FieldExample>
          <FieldExample name="nickname">
            <Form.Field.Editable name="nickname" />
          </FieldExample>
          <FieldExample name="passport">
            <Form.Field.MaskedInput
              name="passport"
              mask="99 99 999999"
              formatDescription="10 digits, e.g. 12 34 567890"
            />
          </FieldExample>
          <FieldExample name="content">
            <Form.Field.RichText name="content" minHeight="120px" />
          </FieldExample>
          <FieldExample name="slug">
            <Form.Field.Slug name="slug" source="name" />
          </FieldExample>

          <Separator />

          {/* === ЧИСЛОВЫЕ (8) === */}
          <FieldGroupHeading group="number-fields" />
          <FieldExample name="quantity">
            <Form.Field.Number name="quantity" />
          </FieldExample>
          <ValuesPreview group="number-fields" />
          <FieldExample name="itemCount">
            <Form.Field.NumberInput name="itemCount" min={0} max={999} step={1} />
          </FieldExample>
          <FieldExample name="volume">
            <Form.Field.Slider name="volume" />
          </FieldExample>
          <FieldExample name="price">
            <Form.Field.Currency name="price" />
          </FieldExample>
          <FieldExample name="priceKopecks">
            <Form.Field.Currency name="priceKopecks" minorUnitScale={100} />
          </FieldExample>
          <FieldExample name="discount">
            <Form.Field.Percentage name="discount" />
          </FieldExample>
          <FieldExample name="annualRateBps">
            <Form.Field.Percentage name="annualRateBps" min={0} max={10000} decimalScale={1} minorUnitScale={100} />
          </FieldExample>
          <FieldExample name="rating">
            <Form.Field.Rating name="rating" />
          </FieldExample>

          <Separator />

          {/* === ВЫБОР (10) === */}
          <FieldGroupHeading group="selection-fields" />
          <ValuesPreview group="selection-fields" />
          <FieldExample name="framework">
            <Form.Field.Select name="framework" options={frameworkOptions} />
          </FieldExample>
          <FieldExample name="status">
            <Form.Field.NativeSelect name="status" options={nativeSelectOptions} placeholder="Choose status" />
          </FieldExample>
          <FieldExample name="search">
            <Form.Field.Combobox name="search" options={searchOptions} />
          </FieldExample>
          <FieldExample name="cityAutocomplete">
            <Form.Field.Autocomplete name="cityAutocomplete" suggestions={citySuggestions} />
          </FieldExample>
          <FieldExample name="listboxChoice">
            <Form.Field.Listbox name="listboxChoice" options={listboxOptions} />
          </FieldExample>
          <FieldExample name="plan">
            <Form.Field.RadioGroup name="plan" options={planOptions} orientation="horizontal" />
          </FieldExample>
          <FieldExample name="tier">
            <Form.Field.RadioCard name="tier" options={tierOptions} />
          </FieldExample>
          <FieldExample name="size">
            <Form.Field.SegmentedGroup name="size" options={sizeOptions} />
          </FieldExample>
          <FieldExample name="country">
            <Form.Field.Select name="country" options={countryOptions} />
          </FieldExample>
          <FieldExample name="cascadeCity">
            <Form.Field.Select
              name="cascadeCity"
              dependsOn="country"
              options={(deps) => cityByCountry[String(deps.country)] ?? []}
            />
          </FieldExample>

          <Separator />

          {/* === БУЛЕВЫ И МУЛЬТИВЫБОР (4) === */}
          <FieldGroupHeading group="boolean-multi-select" />
          <ValuesPreview group="boolean-multi-select" />
          <FieldExample name="agree">
            <Form.Field.Checkbox name="agree" />
          </FieldExample>
          <FieldExample name="notifications">
            <Form.Field.Switch name="notifications" />
          </FieldExample>
          <FieldExample name="features">
            <Form.Field.CheckboxCard name="features" options={featureOptions} />
          </FieldExample>
          <FieldExample name="tags">
            <Form.Field.Tags name="tags" />
          </FieldExample>

          <Separator />

          {/* === ДАТА И ВРЕМЯ (6) === */}
          <FieldGroupHeading group="date-time" />
          <ValuesPreview group="date-time" />
          <FieldExample name="birthday">
            <Form.Field.Date name="birthday" />
          </FieldExample>
          <FieldExample name="time">
            <Form.Field.Time name="time" />
          </FieldExample>
          <FieldExample name="period">
            <Form.Field.DateRange name="period" />
          </FieldExample>
          <FieldExample name="appointmentAt">
            <Form.Field.DateTimePicker name="appointmentAt" />
          </FieldExample>
          <FieldExample name="workDuration">
            <Form.Field.Duration name="workDuration" />
          </FieldExample>
          <FieldExample name="schedule">
            <Form.Field.Schedule name="schedule" />
          </FieldExample>

          <Separator />

          {/* === АВТО (1) === */}
          <FieldGroupHeading group="auto-field" />
          <ValuesPreview group="auto-field" />
          <FieldExample name="autoField">
            <Form.Field.Auto name="autoField" />
          </FieldExample>

          <Separator />

          {/* === СПЕЦИАЛИЗИРОВАННЫЕ (7) === */}
          <FieldGroupHeading group="specialized" />
          <ValuesPreview group="specialized" />
          <FieldExample name="phone">
            <Form.Field.Phone name="phone" />
          </FieldExample>
          <FieldExample name="address">
            <Form.Field.Address name="address" helperText="Type an address to see its value in the form preview." />
          </FieldExample>
          <FieldExample name="city">
            <Form.Field.City name="city" />
          </FieldExample>
          <FieldExample name="pin">
            <Form.Field.PinInput name="pin" />
          </FieldExample>
          <FieldExample name="otp">
            <Form.Field.OTPInput name="otp" length={6} />
          </FieldExample>
          <FieldExample name="color">
            <Form.Field.ColorPicker name="color" />
          </FieldExample>
          <FieldExample name="files">
            <Form.Field.FileUpload name="files" accept="image/*" maxFiles={3} variant="dropzone" />
          </FieldExample>

          <ValuesPreview />
          <Form.Button.Submit>Submit all fields</Form.Button.Submit>
        </Stack>
      </Form>
    </Stack>
  )
}
