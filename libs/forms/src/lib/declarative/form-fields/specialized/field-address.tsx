'use client'

import { Box, Field, Input, List, Spinner, Text } from '@chakra-ui/react'
import { useStore } from '@tanstack/react-form'
import { type ReactElement, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useDeclarativeFormOptional } from '../../form-context'
import type { AddressFieldProps, AddressValue } from '../../types'
import { createField, FieldError, FieldLabel, useFieldDefaultString } from '../base'
import type { AddressProvider, AddressSuggestion } from './providers'
import { createDaDataProvider } from './providers'

/**
 * Resolve address provider from props, context, or token fallback.
 */
function useAddressProvider(propProvider?: AddressProvider, token?: string): AddressProvider | null {
  const formContext = useDeclarativeFormOptional()

  // Мемоизируем — иначе createDaDataProvider создаёт новый объект при каждом рендере,
  // что вызывает re-render loop через fetchSuggestions → useEffect → запросы к DaData
  const tokenProvider = useMemo(() => (token ? createDaDataProvider({ token }) : null), [token])

  if (propProvider) {
    return propProvider
  }
  if (formContext?.addressProvider) {
    return formContext.addressProvider
  }
  return tokenProvider
}

interface AddressFieldState {
  suggestions: AddressSuggestion[]
  isLoading: boolean
  highlightedIndex: number
  setHighlightedIndex: (index: number) => void
  search: (query: string) => void
  cancelSearch: () => void
  defaultPlaceholder: string
}

interface AddressSearch {
  value: unknown
  timer: ReturnType<typeof setTimeout>
}

/**
 * Form.Field.Address — address input with autocomplete suggestions.
 *
 * Supports pluggable address providers. DaData (Russia) is built-in;
 * pass any `AddressProvider` for other geocoding services.
 *
 * @example With provider (recommended)
 * ```tsx
 * const dadata = createDaDataProvider({ token: '...' })
 * <Form.Field.Address name="address" provider={dadata} />
 * ```
 *
 * @example With token (backward compatible, auto-creates DaData provider)
 * ```tsx
 * <Form.Field.Address name="address" token="dadata-token" />
 * ```
 *
 * @example Return only string value
 * ```tsx
 * <Form.Field.Address name="address" provider={dadata} valueOnly />
 * ```
 */
export const FieldAddress = createField<AddressFieldProps, AddressValue | string, AddressFieldState>({
  displayName: 'FieldAddress',

  useFieldState: (props, _resolved, { form, fullPath }) => {
    const { provider: propProvider, token, minChars = 3, debounceMs = 300, locations } = props
    const provider = useAddressProvider(propProvider, token)

    const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [highlightedIndex, setHighlightedIndex] = useState(-1)
    const activeSearch = useRef<AddressSearch | null>(null)
    const defaultPlaceholder = useFieldDefaultString('formField.address.placeholder')

    const invalidateSearch = useCallback(() => {
      if (activeSearch.current) {
        clearTimeout(activeSearch.current.timer)
        activeSearch.current = null
      }
    }, [])

    const cancelSearch = useCallback(() => {
      invalidateSearch()
      setSuggestions([])
      setIsLoading(false)
      setHighlightedIndex(-1)
    }, [invalidateSearch])

    const fieldValue = useStore(form.store, () => form.getFieldValue(fullPath))
    const isTouched = useStore(form.store, () => form.getFieldMeta(fullPath)?.isTouched)

    useEffect(() => {
      // Сброс снимает isTouched, даже когда текст совпадает с исходным.
      if (activeSearch.current && (!Object.is(activeSearch.current.value, fieldValue) || !isTouched)) {
        cancelSearch()
      }
    }, [fieldValue, isTouched, cancelSearch])

    useEffect(() => invalidateSearch, [invalidateSearch])

    const search = (query: string) => {
      cancelSearch()
      if (!provider || query.length < minChars) {
        return
      }

      const value = form.getFieldValue(fullPath)
      const isCurrent = () =>
        activeSearch.current === request && Object.is(value, form.getFieldValue(fullPath))
        && form.getFieldMeta(fullPath)?.isTouched
      const timer = setTimeout(async () => {
        if (!isCurrent()) { return }
        setIsLoading(true)
        try {
          const results = await provider.getSuggestions(query, {
            count: 10,
            filters: locations ? Object.assign({}, ...locations) : undefined,
          })
          if (isCurrent()) {
            setSuggestions(results)
          }
        } catch (error) {
          if (isCurrent()) {
            console.error('Error loading address suggestions:', error)
          }
        } finally {
          if (isCurrent()) {
            setIsLoading(false)
          }
        }
      }, debounceMs)
      const request = { value, timer }
      activeSearch.current = request
    }

    return {
      suggestions,
      isLoading,
      highlightedIndex,
      setHighlightedIndex,
      search,
      cancelSearch,
      defaultPlaceholder,
    }
  },

  render: ({ field, fullPath, resolved, hasError, errorMessage, componentProps, fieldState }): ReactElement => {
    const { valueOnly = false } = componentProps
    const { suggestions, isLoading, highlightedIndex, setHighlightedIndex, search, cancelSearch, defaultPlaceholder } =
      fieldState
    const value = field.state.value
    const inputValue = typeof value === 'string' ? value : value?.value ?? ''

    const handleSelect = (suggestion: AddressSuggestion) => {
      cancelSearch()
      field.handleChange(valueOnly ? suggestion.value : { value: suggestion.value, data: suggestion.data })
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Tab') {
        cancelSearch()
        return
      }
      if (suggestions.length === 0) {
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
        <Box position="relative" width="100%">
          <Input
            value={inputValue}
            onChange={(e) => {
              const text = e.target.value
              field.handleChange(valueOnly ? text : { value: text })
              search(text)
            }}
            onBlur={() => {
              cancelSearch()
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
          {suggestions.length > 0 && (
            <List.Root
              position="absolute"
              zIndex={10}
              width="100%"
              bg="bg.panel"
              borderWidth="1px"
              borderRadius="md"
              shadow="md"
              maxH="200px"
              overflowY="auto"
              mt={1}
            >
              {suggestions.map((suggestion, index) => (
                <List.Item
                  key={suggestion.value + index}
                  px={3}
                  py={2}
                  cursor="pointer"
                  bg={highlightedIndex === index ? 'bg.muted' : undefined}
                  _hover={{ bg: 'bg.muted' }}
                  onMouseDown={(event) => event.preventDefault()}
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
