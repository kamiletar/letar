import { interpolate } from '@letar/forms-core/i18n'
import {
  applyOptionOverlay,
  CREATE_OPTION_VALUE,
  type CreatedOption,
  type FieldDeps,
  getOptionSearchText,
  getOptionText,
  groupOptions,
  isCreateOptionValue,
  isOptionEditable,
  type LoadOptionsFn,
  type LoadSelectedFn,
  mergeCreatedOptions,
  moveListboxActiveIndex,
  type SelectionActionContext,
  type SettleErrorInfo,
  shouldOfferCreate,
  type UIKitOptionRenderState,
  type UpdatedOption,
} from '@letar/forms-core/uikit'
import {
  type ComponentPublicInstance,
  computed,
  defineComponent,
  h,
  nextTick,
  type PropType,
  ref,
  useId,
  type VNodeChild,
  watch,
} from 'vue'
import { resolveFieldMeta, withFieldValidation } from '../core/field-wiring'
import { useAppFormContext, useRegisterFieldLabel } from '../core/form-context'
import { useFormGroup } from '../core/form-group'
import { useDebounce } from '../core/use-debounce'
import { useListboxPopup } from '../core/use-listbox-popup'
import { usePromiseSearch } from '../core/use-promise-search'
import { useSelectedLoader } from '../core/use-selected-loader'
import { useSelectionActionsState } from '../core/use-selection-actions-state'
import type { FieldSelectOption } from './field-select'
import { SelectionActionsProvider, SelectionOptionProvider } from './selection-context'
import { SelectCreateButton, SelectEditButton } from './selection-slots'
import { selectionStrings } from './selection-strings'
import { dependentHelperText, DependentLiveRegion, useDependentFieldUi } from './use-dependent-field-ui'

export interface FieldComboboxOption extends FieldSelectOption {
  textValue?: string
  group?: string
}

const FieldComboboxBase = defineComponent({
  name: 'FieldCombobox',

  props: {
    name: { type: String, required: true },
    label: { type: String as PropType<string | undefined>, required: false, default: undefined },
    placeholder: { type: String as PropType<string | undefined>, required: false, default: undefined },
    /** Статичные опции. Ровно один источник опций — либо это, либо `loadOptions` */
    options: { type: Array as PropType<FieldComboboxOption[] | undefined>, required: false, default: undefined },
    /** Своё содержимое пункта списка; примитив рисует вторую строку (`description`) сам, только без этого пропа */
    renderOption: {
      type: Function as PropType<(option: FieldComboboxOption, state: UIKitOptionRenderState) => VNodeChild>,
      required: false,
      default: undefined,
    },
    /**
     * Свой текст поля ввода для выбранного значения (аналог `renderValue` у `Field.Select`, но
     * результат — строка: у Combobox отдельного триггера нет, «значение» — это и есть текст поля
     * ввода).
     * пустой результат откатывается на текст опции (`textValue`/`label`)
     */
    renderValue: {
      type: Function as PropType<(option: FieldComboboxOption) => string>,
      required: false,
      default: undefined,
    },
    /**
     * Промис-путь: записи по строке поиска (server action, `fetch`, SDK). Запрос уходит через
     * `debounce`, когда набрано `minChars` (по умолчанию 1) и список хоть раз открывали. Новый
     * запрос отменяет прошлый, применяется только последний ответ; при ошибке — «Не удалось
     * загрузить» и «Повторить», автоповторов нет
     */
    loadOptions: {
      type: Function as PropType<LoadOptionsFn<unknown> | undefined>,
      required: false,
      default: undefined,
    },
    /** Запись текущего значения, когда её нет в выдаче `loadOptions`; кэш на экземпляр поля */
    loadSelected: {
      type: Function as PropType<LoadSelectedFn<unknown> | undefined>,
      required: false,
      default: undefined,
    },
    /** Как запись `loadOptions`/`loadSelected` становится опцией — обязательны на промис-пути */
    getLabel: {
      type: Function as PropType<((item: unknown) => string) | undefined>,
      required: false,
      default: undefined,
    },
    getValue: {
      type: Function as PropType<((item: unknown) => string | number) | undefined>,
      required: false,
      default: undefined,
    },
    /** Строковая подпись записи, когда `getLabel` возвращает не то, что искать/показывать (typeahead, поле ввода) */
    getTextValue: {
      type: Function as PropType<((item: unknown) => string | undefined) | undefined>,
      required: false,
      default: undefined,
    },
    /** Вторая строка опции в списке — для записей `loadOptions` (статичные `options` несут свой `description`) */
    getDescription: {
      type: Function as PropType<((item: unknown) => string | undefined) | undefined>,
      required: false,
      default: undefined,
    },
    getDisabled: {
      type: Function as PropType<((item: unknown) => boolean | undefined) | undefined>,
      required: false,
      default: undefined,
    },
    getEditable: {
      type: Function as PropType<((item: unknown) => boolean | undefined) | undefined>,
      required: false,
      default: undefined,
    },
    /** Запись ещё не подтверждена сервером (оптимистичное обновление) — приглушена, не выбирается */
    getPending: {
      type: Function as PropType<((item: unknown) => boolean | undefined) | undefined>,
      required: false,
      default: undefined,
    },
    /** Минимум символов для запроса `loadOptions` (по умолчанию 1; `0` — с пустой строкой при открытии) */
    minChars: { type: Number as PropType<number | undefined>, required: false, default: undefined },
    /** Задержка перед запросом `loadOptions`, мс (по умолчанию 300) */
    debounce: { type: Number as PropType<number | undefined>, required: false, default: undefined },
    /** Ошибка `loadOptions`/`loadSelected` (отменённый запрос — не ошибка): лог или тост */
    onLoadError: {
      type: Function as PropType<((error: unknown) => void) | undefined>,
      required: false,
      default: undefined,
    },
    /** Создание новой записи справочника без ухода из формы (§16) — конвейер см. `useSelectionActionsState` */
    onCreate: {
      type: Function as PropType<
        ((search: string, ctx: SelectionActionContext) => Promise<CreatedOption | null>) | undefined
      >,
      required: false,
      default: undefined,
    },
    /** Правка опции на месте (карандаш) — тот же конвейер, что `onCreate` */
    onUpdate: {
      type: Function as PropType<
        ((option: FieldComboboxOption, ctx: SelectionActionContext) => Promise<UpdatedOption | null>) | undefined
      >,
      required: false,
      default: undefined,
    },
    /** Отказ подтверждения оптимистичного действия; без обработчика — встроенное сообщение под полем */
    onSettleError: {
      type: Function as PropType<((info: SettleErrorInfo) => void) | undefined>,
      required: false,
      default: undefined,
    },
    /** Мс до признания оптимистичного действия неподтверждённым; по умолчанию 30 000 (`DEFAULT_SETTLE_TIMEOUT`) */
    settleTimeout: { type: Number as PropType<number | undefined>, required: false, default: undefined },
    /** Подпись служебного пункта «+ Добавить "<текст>"»; по умолчанию `«<createVerb>»` */
    createLabel: { type: String as PropType<string | undefined>, required: false, default: undefined },
    /** `false` прячет служебный пункт создания, оставляя саму возможность вызвать `Field.Combobox.CreateButton` вручную */
    createItem: { type: Boolean as PropType<boolean | undefined>, required: false, default: undefined },
    /** Подвал списка (обычно `Field.Combobox.CreateButton`) — для своего `renderOption` без встроенного пункта создания */
    listFooter: { type: null as unknown as PropType<VNodeChild>, required: false, default: undefined },
    /** Путь(и) родительского поля(ей) — поле блокируется, пока родитель(и) не заполнены (§18) */
    dependsOn: { type: [String, Array] as PropType<string | readonly string[]>, required: false, default: undefined },
    /** Родитель считается заполненным, если вернуть `false` — по умолчанию проверка на непустое значение */
    depsReady: { type: Function as PropType<(deps: FieldDeps) => boolean>, required: false, default: undefined },
    /** Очищать своё значение при смене родителя; по умолчанию `true` при наличии `dependsOn` */
    clearOnParentChange: { type: Boolean as PropType<boolean | undefined>, required: false, default: undefined },
    /** Блокировать управление, пока родитель(и) не готовы; по умолчанию `true` при наличии `dependsOn` */
    disableWhenParentEmpty: { type: Boolean as PropType<boolean | undefined>, required: false, default: undefined },
    /** Свой текст в заблокированном поле вместо автоматической подсказки «Сначала выберите «…»» */
    placeholderWhenDisabled: { type: String as PropType<string | undefined>, required: false, default: undefined },
  },
  setup(props) {
    const { form, schema, dependents, labels } = useAppFormContext()
    const { fieldSchema, label, placeholder, required, fullPath } = resolveFieldMeta(
      schema,
      props.name,
      props.label,
      props.placeholder,
    )
    const group = useFormGroup()
    const id = useId()
    const listboxId = `${id}-listbox`
    const errorId = `${id}-error`
    const search = ref<string | null>(null)
    const query = computed(() => search.value ?? '')
    const asyncSearch = computed(() => !props.options && !!props.loadOptions)
    const minChars = computed(() => props.minChars ?? (asyncSearch.value ? 1 : 0))
    const debouncedSearch = useDebounce(() => query.value, () => props.debounce ?? 300)
    const searchEnabled = ref(false)

    useRegisterFieldLabel(labels, fullPath, () => label)
    const values = form.useStore((state: { values: Record<string, unknown> }) => state.values)
    const fieldPath = fullPath.replace(/\[(\d+)\]/g, '.$1').split('.')
    const rawValue = form.useStore((state: { values: Record<string, unknown> }) =>
      fieldPath.reduce<unknown>(
        (value, segment) =>
          value !== null && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined,
        state.values,
      ) as string | undefined
    )
    const valueKey = computed(() => String(rawValue.value ?? ''))
    const dependent = useDependentFieldUi<FieldDeps>({
      fullPath,
      label,
      schema,
      labels,
      dependents,
      groupPath: () => group?.name ?? null,
      values: () => values.value,
      setValue: (value) => form.setFieldValue(fullPath, value),
      dependsOn: () => props.dependsOn,
      depsReady: props.depsReady,
      clearOnParentChange: props.clearOnParentChange,
      disableWhenParentEmpty: props.disableWhenParentEmpty,
      placeholderWhenDisabled: props.placeholderWhenDisabled,
    })
    const getDeps = () => dependent.deps.value
    const getDepsKey = () => dependent.state.depsKey.value
    const server = usePromiseSearch<unknown, FieldDeps>({
      loadOptions: props.loadOptions ? (search, ctx) => props.loadOptions!(search, ctx) : undefined,
      search: () => debouncedSearch.value,
      enabled: () =>
        asyncSearch.value && searchEnabled.value && dependent.state.ready.value
        && query.value.length >= minChars.value && debouncedSearch.value.length >= minChars.value,
      deps: getDeps,
      depsKey: getDepsKey,
      onLoadError: (error) => props.onLoadError?.(error),
    })
    function toOption(item: unknown): FieldComboboxOption | undefined {
      if (item === undefined || item === null || !props.getLabel || !props.getValue) {
        return undefined
      }
      return {
        label: props.getLabel(item),
        value: String(props.getValue(item)),
        textValue: props.getTextValue?.(item),
        description: props.getDescription?.(item),
        disabled: props.getDisabled?.(item),
        editable: props.getEditable?.(item),
        pending: props.getPending?.(item),
        data: item,
      }
    }

    const sourceOptions = computed(() =>
      props.options ?? (server.data.value ?? []).map(toOption).filter((option) => option !== undefined)
    )
    const actions = useSelectionActionsState({
      appOptions: () => sourceOptions.value,
      value: () => rawValue.value,
      onSettleError: props.onSettleError,
      settleTimeout: props.settleTimeout,
      deps: getDeps,
      depsKey: getDepsKey,
    })
    const mergedOptions = computed(() => {
      const shown = actions.hasOwnCreatePending.value
        ? sourceOptions.value.filter((option) => !option.pending)
        : sourceOptions.value
      return mergeCreatedOptions<FieldComboboxOption>(
        applyOptionOverlay(shown, actions.overlay.value),
        actions.createdOptions.value.map((option) => ({ ...option, value: String(option.value) })),
      )
    })
    const optionsByValue = computed(() => new Map(mergedOptions.value.map((option) => [option.value, option])))
    const selectedLoader = useSelectedLoader<unknown, FieldDeps>({
      loadSelected: props.loadSelected ? (value, ctx) => props.loadSelected!(value, ctx) : undefined,
      value: () => valueKey.value,
      enabled: () => !optionsByValue.value.has(valueKey.value),
      onLoadError: (error) => props.onLoadError?.(error),
      deps: getDeps,
    })
    const selectedFromLoader = computed(() => toOption(selectedLoader.data.value))
    // Поисковая выдача меняется независимо от выбранного значения.
    const remembered = ref<FieldComboboxOption>()
    watch(() => [valueKey.value, optionsByValue.value, selectedFromLoader.value] as const, ([key, options, loaded]) => {
      remembered.value = options.get(key) ?? (loaded?.value === key ? loaded : undefined)
        ?? (remembered.value?.value === key ? remembered.value : undefined)
    }, { immediate: true })
    const selectedKey = computed(() => actions.pendingSelection.value ?? valueKey.value)
    const selectedOption = computed(() =>
      optionsByValue.value.get(selectedKey.value)
        ?? (remembered.value?.value === selectedKey.value
          ? applyOptionOverlay([remembered.value], actions.overlay.value)[0]
          : undefined)
    )
    const selectedText = computed(() =>
      selectedOption.value
        ? props.renderValue?.(selectedOption.value) || getOptionText(selectedOption.value)
        : selectedKey.value
    )
    const createVerb = computed(() => props.createLabel ?? selectionStrings.createVerb)
    const createLabel = (text: string) => `+ ${createVerb.value} "${text}"`
    const visible = computed(() => {
      const text = query.value
      if (text.length < minChars.value) {
        return []
      }
      const needle = text.toLowerCase()
      const serverKeys = new Set(sourceOptions.value.map((option) => option.value))
      const results = mergedOptions.value.filter((option) =>
        (asyncSearch.value && serverKeys.has(option.value))
        || getOptionSearchText(option).toLowerCase().includes(needle)
      )
      return props.onCreate && props.createItem !== false
          && shouldOfferCreate(text, mergedOptions.value.map(getOptionText))
        ? [...results, { value: CREATE_OPTION_VALUE, label: createLabel(text.trim()) }]
        : results
    })
    const groups = computed(() => groupOptions(visible.value))
    const ordered = computed(() => groups.value ? [...groups.value.values()].flat() : visible.value)
    const popupOptions = computed(() =>
      ordered.value.map((option: FieldComboboxOption) => ({
        value: option.value,
        disabled: !!option.disabled || !!option.pending,
      }))
    )

    let changeValue: ((value: string) => void) | undefined
    function runCreate() {
      const onCreate = props.onCreate
      const text = query.value.trim()
      if (!onCreate || dependent.blocked.value) {
        return
      }
      search.value = null
      actions.run({
        kind: 'create',
        scope: 'option',
        call: (ctx) => onCreate(text, ctx),
        apply: (created, info) => {
          actions.addCreatedOption(created)
          if (!info.optimistic || info.selectionHeld) {
            changeValue?.(String(created.value))
          }
          if (asyncSearch.value) {
            server.reload()
          }
        },
      })
    }

    function runEdit(option: unknown, scope: 'option' | 'value') {
      const onUpdate = props.onUpdate
      if (!onUpdate || dependent.blocked.value) {
        return
      }
      const source = option as FieldComboboxOption
      const fromValue = source.value
      actions.run({
        kind: 'edit',
        scope,
        fromValue,
        call: (ctx) => onUpdate(source, ctx),
        apply: (updated) => {
          actions.recordEdit(fromValue, updated)
          selectedLoader.invalidate(fromValue)
          if (valueKey.value === fromValue) {
            remembered.value = { ...source, ...updated, value: String(updated.value) }
            if (String(updated.value) !== fromValue) {
              changeValue?.(String(updated.value))
            }
          }
          if (asyncSearch.value) {
            server.reload()
          }
        },
      })
    }

    const popup = useListboxPopup({
      options: () => popupOptions.value,
      idBase: id,
      typeAhead: false,
      selectedValue: () => selectedKey.value,
      onSelect: ({ value }) => {
        if (isCreateOptionValue(value)) {
          runCreate()
        } else {
          changeValue?.(value)
          search.value = null
        }
      },
    })
    actions.controlRef.value = {
      close: popup.closePopup,
      focusTrigger: () => popup.triggerRef.value?.focus(),
    }

    function open() {
      if (!actions.pending.value && !dependent.blocked.value) {
        searchEnabled.value = true
        popup.openPopup()
      }
    }

    watch(popupOptions, (next, previous) => {
      if (!popup.isOpen.value) {
        return
      }
      const key = previous[popup.activeIndex.value]?.value
      const nextIndex = next.findIndex((option) => option.value === key && !option.disabled)
      popup.activeIndex.value = nextIndex >= 0 ? nextIndex : moveListboxActiveIndex(next, -1, 'first')
    })
    watch(popup.activeDescendantId, (activeId) => {
      if (activeId) {
        void nextTick(() => document.getElementById(activeId)?.scrollIntoView?.({ block: 'nearest' }))
      }
    })
    watch(getDepsKey, () => {
      search.value = null
      popup.closePopup()
    }, { flush: 'sync' })
    watch(valueKey, () => {
      search.value = null
    })

    function optionContext(option: FieldComboboxOption, scope: 'option' | 'value') {
      return {
        option,
        scope,
        text: getOptionText(option),
        editable: isOptionEditable(option, !!props.onUpdate),
      }
    }
    function editButton(option: FieldComboboxOption, scope: 'option' | 'value') {
      return optionContext(option, scope).editable
        ? h(SelectionOptionProvider, { value: optionContext(option, scope) }, { default: () => h(SelectEditButton) })
        : null
    }

    return () =>
      withFieldValidation(form, fullPath, fieldSchema, (field, hasError, errorMessage) => {
        changeValue = (value) => field.handleChange(value)
        const blocked = dependent.blocked.value
        const { helperText, describedBy } = dependentHelperText(dependent, hasError)
        function renderOption(option: FieldComboboxOption, index: number) {
          const selected = option.value === selectedKey.value
          const active = popup.activeIndex.value === index
          const create = isCreateOptionValue(option.value)
          const content = create
            ? [option.label]
            : props.renderOption
            ? [h(SelectionOptionProvider, { value: optionContext(option, 'option') }, {
              default: () =>
                props.renderOption!(option, { selected, disabled: !!option.disabled, pending: !!option.pending }),
            })]
            : [
              h('span', option.label),
              option.description
                ? h('span', { class: 'letar-field__combobox-option-description' }, option.description)
                : null,
              editButton(option, 'option'),
            ]
          return h('li', {
            id: popup.optionId(index),
            key: option.value,
            role: 'option',
            class: 'letar-field__combobox-option',
            'aria-selected': selected,
            'aria-disabled': option.disabled || undefined,
            'aria-busy': option.pending || undefined,
            'data-active': active || undefined,
            'data-pending': option.pending || undefined,
            onMousedown: (event: Event) => event.preventDefault(),
            onClick: () => popup.selectIndex(index),
            onMouseenter: () => {
              if (!option.disabled && !option.pending) {
                popup.activeIndex.value = index
              }
            },
          }, content)
        }

        function renderRows() {
          if (!groups.value) {
            return ordered.value.map(renderOption)
          }
          let index = 0
          return [...groups.value].map(([name, options]) =>
            h('li', { key: name, role: 'presentation' }, [
              name ? h('div', { 'aria-hidden': 'true', class: 'letar-field__combobox-group-label' }, name) : null,
              h(
                'ul',
                { role: 'group', 'aria-label': name || undefined },
                options.map((option) => renderOption(option, index++)),
              ),
            ])
          )
        }

        return h('div', { class: 'letar-field', 'data-field-name': props.name }, [
          label ? h('label', { for: id, class: 'letar-field__label' }, `${label}${required ? ' *' : ''}`) : null,
          h(SelectionActionsProvider, {
            value: {
              pending: actions.pending.value,
              canCreate: !!props.onCreate,
              hasOnUpdate: !!props.onUpdate,
              interactive: !blocked,
              search: query.value.trim(),
              runCreate,
              runEdit,
              strings: {
                edit: selectionStrings.edit,
                editAria: (text: string) => `${selectionStrings.edit}: ${text}`,
                create: `+ ${createVerb.value}`,
                createWithSearch: createLabel,
              },
            },
          }, {
            default: () =>
              h('div', { class: 'letar-field__combobox' }, [
                h('input', {
                  id,
                  ref: popup.triggerRef,
                  class: 'letar-field__control',
                  type: 'text',
                  role: 'combobox',
                  autocomplete: 'off',
                  value: search.value ?? selectedText.value,
                  placeholder: blocked ? dependent.blockedPlaceholder.value : placeholder ?? 'Поиск...',
                  disabled: blocked,
                  'aria-readonly': actions.pending.value || undefined,
                  readonly: actions.pending.value,
                  'aria-autocomplete': 'list',
                  'aria-haspopup': 'listbox',
                  'aria-expanded': popup.isOpen.value,
                  'aria-controls': popup.isOpen.value ? listboxId : undefined,
                  'aria-activedescendant': popup.activeDescendantId.value,
                  'aria-required': required || undefined,
                  'aria-invalid': hasError || undefined,
                  'aria-describedby': hasError ? errorId : describedBy,
                  'data-field-name': props.name,
                  onFocus: open,
                  onClick: open,
                  onInput: (event: Event) => {
                    search.value = (event.target as HTMLInputElement).value
                    if (!search.value && valueKey.value) {
                      changeValue?.('')
                    }
                    open()
                  },
                  onKeydown: (event: KeyboardEvent) => {
                    if (event.isComposing || actions.pending.value) {
                      return
                    }
                    if (!popup.isOpen.value && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                      open()
                      if (event.key === 'ArrowUp') {
                        popup.activeIndex.value = moveListboxActiveIndex(popupOptions.value, -1, 'last')
                      }
                      event.preventDefault()
                      return
                    }
                    popup.onKeydown(event)
                    if (event.key === 'Escape') {
                      search.value = null
                    }
                  },
                  onBlur: (event: FocusEvent) => {
                    const panel = document.getElementById(`${id}-panel`)
                    if (!panel?.contains(event.relatedTarget as Node | null)) {
                      popup.closePopup()
                      search.value = null
                    }
                    field.handleBlur()
                  },
                }),
                selectedOption.value ? editButton(selectedOption.value, 'value') : null,
                popup.isOpen.value
                  ? h('div', {
                    id: `${id}-panel`,
                    ref: (node: Element | ComponentPublicInstance | null) =>
                      popup.floatingRef(node as HTMLElement | null),
                    style: popup.floatingStyles,
                    class: 'letar-field__combobox-popup',
                    onFocusout: (event: FocusEvent) => {
                      const target = event.relatedTarget as Node | null
                      if (target !== popup.triggerRef.value && !(event.currentTarget as HTMLElement).contains(target)) {
                        popup.closePopup()
                        search.value = null
                      }
                    },
                  }, [
                    h('ul', {
                      id: listboxId,
                      role: 'listbox',
                      class: 'letar-field__combobox-list',
                      'aria-label': label,
                    }, renderRows()),
                    server.isLoading.value ? h('p', { role: 'status' }, 'Загрузка…') : null,
                    server.error.value
                      ? h('div', [
                        h('span', { role: 'status' }, 'Не удалось загрузить список'),
                        h('button', { type: 'button', onClick: server.reload }, 'Повторить'),
                      ])
                      : null,
                    !server.isLoading.value && !server.error.value && !ordered.value.length
                      && query.value.length >= minChars.value
                      ? h('p', { role: 'status' }, selectionStrings.empty)
                      : null,
                    props.listFooter,
                  ])
                  : null,
              ]),
          }),
          helperText ?? null,
          DependentLiveRegion(dependent),
          actions.settleFailure.value
            ? h(
              'p',
              { role: 'status', 'data-settle-error': '' },
              interpolate(selectionStrings.settleError, {
                label: actions.settleFailure.value.label,
              }),
            )
            : null,
          hasError ? h('p', { id: errorId, class: 'letar-field__error', role: 'alert' }, errorMessage) : null,
        ])
      })
  },
})

/** Кнопки действий для пользовательской разметки опции. */
export const FieldCombobox: typeof FieldComboboxBase & {
  EditButton: typeof SelectEditButton
  CreateButton: typeof SelectCreateButton
} = Object.assign(FieldComboboxBase, {
  EditButton: SelectEditButton,
  CreateButton: SelectCreateButton,
})
