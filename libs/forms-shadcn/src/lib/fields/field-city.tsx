'use client'

import {
  type AddressProvider,
  type AddressSuggestion,
  type CityEntry,
  loadCities,
  searchCities,
} from '@letar/forms-core/address'
import { resolveStaticFormText } from '@letar/forms-core/i18n'
import { useDebounce, useFieldPlaceholderString, useFormI18n } from '@letar/forms-react'
import { useStore } from '@tanstack/react-form'
import type { ReactElement } from 'react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { LabeledFieldWrapper } from '../uikit/labeled-field-wrapper'
import { createField } from '../uikit/primitives'
import { Combobox } from '../uikit/primitives/combobox'
import { useResolvedAddressProvider } from '../utils/use-address-provider'
import { FieldCombobox } from './field-combobox'
import { SHADCN_NO_PROVIDER_LOCALE } from './selection-strings'
import type { CityFieldProps } from './types'

interface CityFieldState {
  controlId: string
  inputValue: string
  setInputValue: (value: string) => void
  suggestions: AddressSuggestion[]
  isLoading: boolean
  initializedRef: React.RefObject<boolean>
  placeholder: string
}

/**
 * Form.Field.City — shadcn-скин.
 *
 * Тот же `AddressProvider`/`shadcnUIKit.Combobox`-паттерн, что и `FieldAddress`, но значение —
 * простая строка (имя города), не `AddressValue`, и `bounds` ограничивает подсказки уровнем
 * city/settlement. Chakra-версия сохраняет
 * введённый вручную текст на `blur`, если пользователь набрал название и не кликнул подсказку —
 * `UIKitComboboxProps` не даёт колбэк `onBlur` (примитив общий с `FieldCombobox`/`FieldAddress`,
 * им это не требовалось), поэтому здесь значение поля обновляется только через выбор подсказки
 * или полное стирание текста.
 */
const FieldCityProvider = createField<
  CityFieldProps & { resolvedProvider: AddressProvider | null },
  string,
  CityFieldState
>({
  displayName: 'FieldCity',

  useFieldState: (props, _resolved, { form, fullPath }): CityFieldState => {
    const { resolvedProvider: provider, minChars = 2, debounceMs = 300 } = props
    const controlId = useId()

    const [inputValue, setInputValue] = useState('')
    const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const initializedRef = useRef(false)
    const justSelectedRef = useRef(false)

    const debouncedQuery = useDebounce(inputValue, debounceMs)
    const placeholder = useFieldPlaceholderString('formFieldPlaceholder.city', SHADCN_NO_PROVIDER_LOCALE)

    // Инициализация `inputValue` из значения поля (сценарий `defaultValues` при редактировании) —
    // хук вызывается здесь, на верхнем уровне `FieldComponent`, а не внутри render-prop
    // `<form.Field>`: синхронный `setInputValue()` там обновлял бы состояние `FieldCity` во
    // время рендера чужого компонента (React: «Cannot update a component while rendering a
    // different component»). `useStore` даёт живое значение поля до монтирования `<form.Field>`.
    const fieldValue = useStore(form.store, () => form.getFieldValue(fullPath)) as string | undefined
    useEffect(() => {
      if (!initializedRef.current && fieldValue && fieldValue !== inputValue) {
        initializedRef.current = true
        setInputValue(fieldValue)
      }
    }, [fieldValue])

    const fetchSuggestions = useCallback(
      async (query: string) => {
        if (query.length < minChars || !provider) {
          setSuggestions([])
          return
        }

        setIsLoading(true)
        try {
          const results = await provider.getSuggestions(query, { count: 7, bounds: { from: 'city', to: 'settlement' } })
          setSuggestions(results)
        } catch (error) {
          console.error('Error loading city suggestions:', error)
          setSuggestions([])
        } finally {
          setIsLoading(false)
        }
      },
      [provider, minChars],
    )

    useEffect(() => {
      if (justSelectedRef.current) {
        justSelectedRef.current = false
        return
      }
      if (debouncedQuery) {
        fetchSuggestions(debouncedQuery)
      } else {
        setSuggestions([])
      }
    }, [debouncedQuery, fetchSuggestions])

    return { controlId, inputValue, setInputValue, suggestions, isLoading, initializedRef, placeholder }
  },

  render: ({ field, fullPath, resolved, hasError, errorMessage, fieldState }): ReactElement => {
    const { inputValue, setInputValue, suggestions, isLoading, placeholder } = fieldState

    const options = suggestions.map((s) => ({ label: s.label, value: s.value }))

    const handleValueChange = (value: string | undefined) => {
      const suggestion = suggestions.find((s) => s.value === value)
      if (!suggestion) { return }
      const cityName = (suggestion.data?.city as string) || (suggestion.data?.settlement as string) || suggestion.value
      setInputValue(cityName)
      field.handleChange(cityName)
    }

    const handleInputChange = (value: string) => {
      setInputValue(value)
      // Стёрли текст — сразу очищаем значение поля, как у Chakra-версии
      if (!value) { field.handleChange('') }
    }

    return (
      <LabeledFieldWrapper
        controlId={fieldState.controlId}
        resolved={resolved}
        hasError={hasError}
        errorMessage={errorMessage}
        fullPath={fullPath}
      >
        <Combobox
          id={fieldState.controlId}
          aria-invalid={hasError || undefined}
          aria-required={resolved.required || undefined}
          inputValue={inputValue}
          onInputChange={handleInputChange}
          onValueChange={handleValueChange}
          options={options}
          loading={isLoading}
          placeholder={resolved.placeholder ?? placeholder}
          disabled={resolved.disabled}
          data-field-name={fullPath}
        />
      </LabeledFieldWrapper>
    )
  },
})

async function loadSelectedCity(value: string): Promise<CityEntry | null> {
  if (!value) {
    return null
  }
  const found = (await loadCities()).find((city) => city.value === value)
  return found ?? { name: value, region: '', value }
}

async function createOtherCity(text: string) {
  const name = text.trim()
  return name ? { label: name, value: name, data: { name, region: '', value: name } } : null
}

function FieldCityDictionary({
  provider: _provider,
  token: _token,
  source: _source,
  minChars: _minChars,
  debounceMs: _debounceMs,
  limit = 20,
  allowOther = true,
  otherLabel,
  ...base
}: CityFieldProps): ReactElement {
  const i18n = useFormI18n()
  const placeholder = useFieldPlaceholderString('formFieldPlaceholder.city', SHADCN_NO_PROVIDER_LOCALE)
  const defaultOtherLabel = i18n
    ? resolveStaticFormText(
      i18n,
      'formField.city.other',
      (locale) => locale.split('-')[0] === 'ru' ? 'Другой город' : 'Other city',
    )
    : 'Другой город'
  const loadOptions = useCallback(async (query: string) => searchCities(await loadCities(), query, limit), [limit])

  return (
    <FieldCombobox<CityEntry>
      {...base}
      placeholder={base.placeholder ?? placeholder}
      loadOptions={loadOptions}
      loadSelected={loadSelectedCity}
      getLabel={(city) => city.name}
      getValue={(city) => city.value}
      getDescription={(city) => city.region !== city.name ? city.region : undefined}
      minChars={0}
      debounce={0}
      onCreate={allowOther ? createOtherCity : undefined}
      createLabel={otherLabel ?? defaultOtherLabel}
    />
  )
}

export function FieldCity(props: CityFieldProps): ReactElement {
  const provider = useResolvedAddressProvider(props.provider, props.token)
  const source = props.source ?? (provider ? 'provider' : 'dictionary')
  return source === 'dictionary'
    ? <FieldCityDictionary {...props} />
    : <FieldCityProvider {...props} resolvedProvider={provider} />
}
