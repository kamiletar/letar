import { type AddressProvider, createDaDataProvider } from '@letar/forms-core/address'
import { computed, defineComponent, h, type PropType } from 'vue'
import { resolveFieldMeta, withFieldValidation } from '../core/field-wiring'
import { useAppFormContext } from '../core/form-context'
import { useAddressSuggestions } from '../core/use-address-suggestions'
import { citySourceProps, useCityDictionary } from '../core/use-city-dictionary'
import { FieldCombobox } from './field-combobox'
import { fieldWrapper } from './field-utils'

const cityProviderProps = {
  name: { type: String, required: true },
  label: { type: String, default: undefined },
  placeholder: { type: String, default: undefined },
  provider: { type: Object as PropType<AddressProvider>, default: undefined },
  token: { type: String, default: undefined },
  minChars: { type: Number, default: 2 },
  debounceMs: { type: Number, default: 300 },
} as const

/**
 * FieldCity (headless) — инпут с автодополнением города (`bounds: {from: 'city', to: 'settlement'}`,
 * та же `useAddressSuggestions`, что у `FieldAddress`). Значение — голая строка (не `AddressValue`).
 * На blur без выбора подсказки сохраняет введённый текст как есть (тот же UX, что React-версия).
 */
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

    return () =>
      withFieldValidation(form, fullPath, fieldSchema, (field, hasError, errorMessage) =>
        fieldWrapper(
          { name: props.name, label, required, hasError, errorMessage },
          h(
            'div',
            { ref: containerRef, class: 'letar-field__address', style: 'position: relative' },
            [
              h('input', {
                type: 'text',
                class: 'letar-field__control',
                value: inputValue.value,
                placeholder: placeholder ?? 'Введите город',
                'data-field-name': props.name,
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
              isLoading.value ? h('span', { class: 'letar-field__address-spinner' }, '…') : null,
              isOpen.value && suggestions.value.length > 0
                ? h(
                  'ul',
                  { class: 'letar-field__address-suggestions' },
                  suggestions.value.map((suggestion, index) =>
                    h(
                      'li',
                      {
                        key: suggestion.value + index,
                        class: index === highlightedIndex.value
                          ? 'letar-field__address-suggestion--highlighted'
                          : undefined,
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
            ],
          ),
        ))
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
