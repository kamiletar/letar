import { type AddressProvider, createDaDataProvider } from '@letar/forms-core/address'
import {
  citySourceProps,
  resolveFieldMeta,
  useAddressSuggestions,
  useAppFormContext,
  useCityDictionary,
  withFieldValidation,
} from '@letar/forms-vue/core'
import { cn, NATIVE_INPUT_CLASS } from '@letar/tailwind-utils'
import { computed, defineComponent, h, onErrorCaptured, type PropType, ref } from 'vue'
import { FieldWrapper } from '../uikit/primitives'
import { rekaUIKit } from '../uikit/uikit-reka'
import { FieldCombobox } from './field-combobox'

const cityProviderProps = {
  name: { type: String, required: true },
  label: { type: String, default: undefined },
  placeholder: { type: String, default: undefined },
  provider: { type: Object as PropType<AddressProvider>, default: undefined },
  token: { type: String, default: undefined },
  minChars: { type: Number, default: 2 },
  debounceMs: { type: Number, default: 300 },
} as const

/** FieldCity (Reka-скин) — та же `useAddressSuggestions`, что headless-пакет и `FieldAddress`. */
const FieldCityProvider = defineComponent({
  name: 'FieldCityProvider',
  props: cityProviderProps,
  setup(props) {
    const { form, schema } = useAppFormContext()
    const { fieldSchema, label, placeholder, required, fullPath } = resolveFieldMeta(
      schema,
      props.name,
      props.label,
      props.placeholder,
    )

    const tokenProvider = computed(
      () => (!props.provider && props.token ? createDaDataProvider({ token: props.token }) : null),
    )
    const initialDisplay = form.getFieldValue(fullPath) as string | undefined

    const {
      inputValue,
      suggestions,
      isLoading,
      isOpen,
      highlightedIndex,
      containerRef,
      handleInput,
      handleFocus,
      handleKeydown,
      select,
    } = useAddressSuggestions({
      getProvider: () => props.provider ?? tokenProvider.value,
      minChars: props.minChars,
      debounceMs: props.debounceMs,
      count: 7,
      bounds: { from: 'city', to: 'settlement' },
      onSelect: (suggestion) => {
        const cityName = (suggestion.data?.city as string) || (suggestion.data?.settlement as string)
          || suggestion.value
        inputValue.value = cityName
        form.setFieldValue(fullPath, cityName)
      },
    })
    if (initialDisplay) {
      inputValue.value = initialDisplay
    }

    const renderError = ref<Error | null>(null)
    onErrorCaptured((error) => {
      renderError.value = error instanceof Error ? error : new Error(String(error))
      console.error(`[@letar/forms-vue-shadcn] Ошибка в поле "${props.name}":`, error)
      return false
    })

    return () => {
      if (renderError.value) {
        return rekaUIKit.ErrorFallback({ fieldName: props.name, message: renderError.value.message })
      }

      return withFieldValidation(form, fullPath, fieldSchema, (field, hasError, errorMessage) =>
        FieldWrapper({
          label,
          required,
          hasError,
          errorMessage,
          children: h('div', { ref: containerRef, class: 'relative' }, [
            h('input', {
              'data-slot': 'input',
              type: 'text',
              value: inputValue.value,
              placeholder: placeholder ?? 'Введите город',
              'data-field-name': props.name,
              class: cn(NATIVE_INPUT_CLASS),
              onInput: (e: Event) => {
                const value = (e.target as HTMLInputElement).value
                handleInput(value)
                if (!value) {
                  form.setFieldValue(fullPath, '')
                }
              },
              onFocus: handleFocus,
              onBlur: () => {
                if (inputValue.value && inputValue.value !== (field.state.value as string)) {
                  form.setFieldValue(fullPath, inputValue.value)
                }
                field.handleBlur()
              },
              onKeydown: handleKeydown,
            }),
            isLoading.value
              ? h('span', { class: 'absolute top-2.5 right-2.5 text-muted-foreground text-xs' }, '…')
              : null,
            isOpen.value && suggestions.value.length > 0
              ? h(
                'ul',
                {
                  class:
                    'absolute z-10 mt-1 max-h-52 w-full overflow-y-auto rounded-md border border-input bg-popover shadow-md',
                },
                suggestions.value.map((suggestion, index) =>
                  h(
                    'li',
                    {
                      key: suggestion.value + index,
                      class: cn(
                        'cursor-pointer px-3 py-2 text-sm',
                        index === highlightedIndex.value ? 'bg-accent' : 'hover:bg-accent',
                      ),
                      onMousedown: (e: Event) => {
                        e.preventDefault()
                        select(suggestion)
                      },
                    },
                    suggestion.label,
                  )
                ),
              )
              : null,
          ]),
        }))
    }
  },
})

export const FieldCity = defineComponent({
  name: 'FieldCity',
  props: { ...cityProviderProps, ...citySourceProps },
  setup(props) {
    const context = useAppFormContext()
    const dictionary = useCityDictionary(props)
    const { placeholder } = resolveFieldMeta(context.schema, props.name, props.label, props.placeholder)

    return () => {
      const { source, allowOther, otherLabel } = props
      const provider = props.provider ?? context.addressProvider
      const useDictionary = source === 'dictionary' || (!source && !provider && !props.token)
      if (!useDictionary) {
        return h(FieldCityProvider, {
          name: props.name,
          label: props.label,
          placeholder: props.placeholder,
          provider,
          token: props.token,
          minChars: props.minChars,
          debounceMs: props.debounceMs,
        })
      }

      return h(FieldCombobox, {
        name: props.name,
        label: props.label,
        placeholder: props.placeholder ?? placeholder ?? 'Введите город',
        ...dictionary,
        minChars: 0,
        debounce: 0,
        onCreate: allowOther ? dictionary.onCreate : undefined,
        createLabel: otherLabel,
      })
    }
  },
})
