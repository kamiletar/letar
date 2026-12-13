'use client'

import { Box, Field, Input, List, Spinner, Text } from '@chakra-ui/react'
import { useStore } from '@tanstack/react-form'
import { type ReactElement, useCallback, useEffect, useRef, useState } from 'react'
import { useDeclarativeFormOptional } from '../../form-context'
import type { CityFieldProps } from '../../types'
import { createField, FieldError, FieldLabel, useDebounce, useFieldDefaultString } from '../base'
import { FieldCityDictionary } from './city/field-city-dictionary'
import type { AddressProvider, AddressSuggestion } from './providers'
import { createDaDataProvider } from './providers'

function getPublicDaDataKey(): string | undefined {
  if (typeof window === 'undefined') { return undefined }

  try {
    // Next.js подставляет ключ по статическому обращению. В других сборках process может отсутствовать.
    return process.env.NEXT_PUBLIC_DADATA_API_KEY
  } catch {
    return undefined
  }
}

/**
 * Resolve address provider from props, context, token, or env fallback.
 */
function useCityProvider(propProvider?: AddressProvider, token?: string): AddressProvider | null {
  const formContext = useDeclarativeFormOptional()

  // Priority: prop > createForm context > token > env
  if (propProvider) {
    return propProvider
  }
  if (formContext?.addressProvider) {
    return formContext.addressProvider
  }
  if (token) {
    return createDaDataProvider({ token })
  }

  // Backward compatible: try env variable
  const envKey = getPublicDaDataKey()
  if (envKey) {
    return createDaDataProvider({ token: envKey })
  }

  return null
}

/**
 * City field state
 */
interface CityFieldState {
  inputValue: string
  setInputValue: (value: string) => void
  suggestions: AddressSuggestion[]
  setSuggestions: (suggestions: AddressSuggestion[]) => void
  isLoading: boolean
  setIsLoading: (loading: boolean) => void
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  highlightedIndex: number
  setHighlightedIndex: (index: number) => void
  containerRef: React.RefObject<HTMLDivElement | null>
  debouncedQuery: string
  defaultPlaceholder: string
}

/**
 * Form.Field.City — city selection with autocomplete suggestions.
 *
 * Supports pluggable address providers. DaData (Russia) is built-in;
 * pass any `AddressProvider` for other geocoding services.
 * Uses bounds to restrict suggestions to city/settlement level.
 *
 * @example With provider (recommended)
 * ```tsx
 * <Form.Field.City name="city" label="City" provider={dadata} />
 * ```
 *
 * @example With token (backward compatible)
 * ```tsx
 * <Form.Field.City name="city" token="your-token" />
 * ```
 *
 * @example Auto-detect from env (NEXT_PUBLIC_DADATA_API_KEY)
 * ```tsx
 * <Form.Field.City name="city" label="City" />
 * ```
 */
const FieldCityProvider = createField<CityFieldProps, string, CityFieldState>({
  displayName: 'FieldCityProvider',

  useFieldState: (props, _resolved, { form, fullPath }) => {
    const { provider: propProvider, token, minChars = 2, debounceMs = 300 } = props
    const provider = useCityProvider(propProvider, token)

    const [inputValue, setInputValue] = useState('')
    const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [isOpen, setIsOpen] = useState(false)
    const [highlightedIndex, setHighlightedIndex] = useState(-1)
    const containerRef = useRef<HTMLDivElement | null>(null)
    const debouncedQuery = useDebounce(inputValue, debounceMs)
    const defaultPlaceholder = useFieldDefaultString('formField.city.placeholder')
    // Flag: just selected city, skip next fetch
    const justSelectedRef = useRef(false)
    // Flag: inputValue already initialized from field value
    const initializedRef = useRef(false)

    // Инициализация `inputValue` из значения поля (сценарий `defaultValues` при редактировании) —
    // на верхнем уровне `FieldComponent`, а не в render-prop `<form.Field>`: синхронный
    // `setInputValue()` там обновлял бы состояние `FieldCity` во время рендера чужого компонента
    // (React: «Cannot update a component while rendering a different component»). `useStore` даёт
    // живое значение поля до монтирования `<form.Field>`.
    const fieldValue = useStore(form.store, () => form.getFieldValue(fullPath)) as string | undefined
    useEffect(() => {
      if (!initializedRef.current && fieldValue && fieldValue !== inputValue) {
        initializedRef.current = true
        setInputValue(fieldValue)
      }
    }, [fieldValue, inputValue])

    // Fetch city suggestions from provider
    const fetchSuggestions = useCallback(
      async (query: string) => {
        if (query.length < minChars || !provider) {
          setSuggestions([])
          return
        }

        setIsLoading(true)
        try {
          const results = await provider.getSuggestions(query, {
            count: 7,
            bounds: { from: 'city', to: 'settlement' },
          })
          setSuggestions(results)
          setIsOpen(results.length > 0)
        } catch (error) {
          console.error('Error loading city suggestions:', error)
          setSuggestions([])
        } finally {
          setIsLoading(false)
        }
      },
      [provider, minChars],
    )

    // Load on debounced query change
    useEffect(() => {
      if (justSelectedRef.current) {
        justSelectedRef.current = false
        return
      }

      if (debouncedQuery) {
        fetchSuggestions(debouncedQuery)
      } else {
        setSuggestions([])
        setIsOpen(false)
      }
    }, [debouncedQuery, fetchSuggestions])

    // Close on click outside
    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
          setIsOpen(false)
        }
      }

      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    return {
      inputValue,
      setInputValue,
      suggestions,
      setSuggestions,
      isLoading,
      setIsLoading,
      isOpen,
      setIsOpen,
      highlightedIndex,
      setHighlightedIndex,
      containerRef,
      debouncedQuery,
      justSelectedRef,
      initializedRef,
      defaultPlaceholder,
    } as CityFieldState & { justSelectedRef: React.RefObject<boolean>; initializedRef: React.RefObject<boolean> }
  },

  render: ({ field, fullPath, resolved, hasError, errorMessage, fieldState }): ReactElement => {
    const {
      inputValue,
      setInputValue,
      suggestions,
      setSuggestions,
      isLoading,
      isOpen,
      setIsOpen,
      highlightedIndex,
      setHighlightedIndex,
      containerRef,
      defaultPlaceholder,
    } = fieldState
    const { justSelectedRef } = fieldState as CityFieldState & {
      justSelectedRef: React.RefObject<boolean>
      initializedRef: React.RefObject<boolean>
    }

    // Handler for city selection
    const handleSelect = (suggestion: AddressSuggestion) => {
      // Extract city name from provider data, fallback to suggestion value
      const cityName = (suggestion.data?.city as string) || (suggestion.data?.settlement as string) || suggestion.value
      justSelectedRef.current = true
      setInputValue(cityName)
      setIsOpen(false)
      setSuggestions([])
      field.handleChange(cityName)
    }

    // Keyboard navigation
    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (!isOpen || suggestions.length === 0) {
        return
      }

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          setHighlightedIndex(highlightedIndex < suggestions.length - 1 ? highlightedIndex + 1 : 0)
          break
        case 'ArrowUp':
          e.preventDefault()
          setHighlightedIndex(highlightedIndex > 0 ? highlightedIndex - 1 : suggestions.length - 1)
          break
        case 'Enter':
          e.preventDefault()
          if (highlightedIndex >= 0) {
            handleSelect(suggestions[highlightedIndex])
          }
          break
        case 'Escape':
          setIsOpen(false)
          break
      }
    }

    return (
      <Field.Root
        invalid={hasError}
        required={resolved.required}
        disabled={resolved.disabled}
        readOnly={resolved.readOnly}
      >
        <FieldLabel label={resolved.label} tooltip={resolved.tooltip} required={resolved.required} />
        <Box ref={containerRef} position="relative" width="100%">
          <Input
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value)
              setHighlightedIndex(-1)
              // If user erases text, update form value
              if (!e.target.value) {
                field.handleChange('')
              }
            }}
            onFocus={() => {
              if (suggestions.length > 0) {
                setIsOpen(true)
              }
            }}
            onBlur={() => {
              // If user typed without selecting from suggestions — save as is
              if (inputValue && inputValue !== (field.state.value as string)) {
                field.handleChange(inputValue)
              }
              field.handleBlur()
            }}
            onKeyDown={handleKeyDown}
            placeholder={resolved.placeholder ?? defaultPlaceholder}
            data-field-name={fullPath}
          />
          {isLoading && (
            <Box position="absolute" right={3} top="50%" transform="translateY(-50%)">
              <Spinner size="sm" />
            </Box>
          )}
          {isOpen && suggestions.length > 0 && (
            <List.Root
              position="absolute"
              zIndex={10}
              width="100%"
              bg="bg.panel"
              borderWidth="1px"
              borderRadius="md"
              shadow="md"
              maxH="250px"
              overflowY="auto"
              mt={1}
              listStyle="none"
            >
              {suggestions.map((suggestion, index) => (
                <List.Item
                  key={`${suggestion.value}-${index}`}
                  px={3}
                  py={2}
                  cursor="pointer"
                  bg={highlightedIndex === index ? 'bg.muted' : undefined}
                  _hover={{ bg: 'bg.muted' }}
                  onClick={() => handleSelect(suggestion)}
                  onMouseEnter={() => setHighlightedIndex(index)}
                >
                  <Text fontSize="sm">{suggestion.label}</Text>
                </List.Item>
              ))}
            </List.Root>
          )}
        </Box>
        <FieldError hasError={hasError} errorMessage={errorMessage} helperText={resolved.helperText} />
      </Field.Root>
    )
  },
})

/**
 * Form.Field.City — выбор города.
 *
 * Два режима (`source`): `dictionary` — встроенный справочник городов России, закрытый список с поиском по
 * вводу и без внешнего API; `provider` — подсказки адресного провайдера (DaData или свой). Без явного `source`
 * берётся `provider`, если он настроен (проп, `createForm`, `token`, `NEXT_PUBLIC_DADATA_API_KEY`), иначе
 * `dictionary` — раньше в этом случае поле было обычным текстовым вводом без подсказок.
 *
 * @example Справочник (по умолчанию без провайдера)
 * ```tsx
 * <Form.Field.City name="city" label="Город" />
 * ```
 */
export function FieldCity(props: CityFieldProps): ReactElement {
  const provider = useCityProvider(props.provider, props.token)
  const source = props.source ?? (provider ? 'provider' : 'dictionary')
  return source === 'dictionary' ? <FieldCityDictionary {...props} /> : <FieldCityProvider {...props} />
}
