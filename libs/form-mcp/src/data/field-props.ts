/**
 * Пропсы, которые нельзя вывести из таблицы «компонент — описание» в `fields.md`.
 * `get_field_props` возвращает их в поле `props`.
 */

/** Один проп поля */
export interface FieldPropInfo {
  /** Имя пропа */
  name: string
  /** Сигнатура/тип (TypeScript) */
  type: string
  /** Значение по умолчанию, если есть */
  default?: string
  /** Описание */
  description: string
}

/** Пропсы зависимости, общие для Select и Combobox (`DependentFieldProps` из `@letar/forms-core/uikit`) */
const DEPENDENCY_PROPS: FieldPropInfo[] = [
  {
    name: 'dependsOn',
    type: 'string | readonly string[]',
    description:
      'Field(s) the list depends on. The path is relative to the current group (like `name`); a leading "/" means from the form root '
      + '(`dependsOn="/countryId"` inside an array row). The `deps` object keys are the names as written, without the "/". '
      + 'From a schema: `@meta("form.dependsOn", "countryId")`.',
  },
  {
    name: 'depsReady',
    type: '(deps: TDeps) => boolean',
    default: 'all deps values are non-empty',
    description: 'Own readiness check of the parents. Empty means undefined, null, "" and []; 0 and false are values. '
      + 'Not ready: the field is disabled (with disableWhenParentEmpty) and the loaders are not called.',
  },
  {
    name: 'clearOnParentChange',
    type: 'boolean',
    default: 'true',
    description:
      'Clear the value when the user EDITS a parent (choice, field.handleChange, form.setFieldValue). Form hydration, reset(values), '
      + 'a new initialValue, UrlSync/useUrlPrefill and restoring a draft do not clear it. Use `dependents.suppress(fn)` from '
      + '`useDeclarativeForm()` to write parent and child together.',
  },
  {
    name: 'disableWhenParentEmpty',
    type: 'boolean',
    default: 'true',
    description:
      'Disable the field while the parents are not ready: native `disabled` plus a visible hint under the field tied to the trigger by aria-describedby. '
      + 'A stored value is shown, not erased.',
  },
  {
    name: 'placeholderWhenDisabled',
    type: 'string',
    default: '"Select «<parent label>» first" (i18n formSelection.dependsOnHint)',
    description: 'Text of the disabled field.',
  },
]

/** Select: три источника опций (ровно один) и `deps` в действиях */
const SELECT_PROPS: FieldPropInfo[] = [
  ...DEPENDENCY_PROPS,
  {
    name: 'options',
    type: 'Option[] | ((deps: TDeps) => Option[])',
    description:
      'Exactly ONE source: `options` | `loadOptions` | `useOptions`. A function of `deps` filters an already loaded full list '
      + '(category -> subcategory) without a request.',
  },
  {
    name: 'loadOptions',
    type: '(search: string, ctx: { signal: AbortSignal; deps: TDeps }) => Promise<TData[]>',
    description:
      "One load per parent value (per depsKey); `search` is always '' (the Select has no server search). The previous parent's options are not shown "
      + 'while the new ones load; `signal` is aborted on a parent change and on unmount. Use getLabel/getValue like the Combobox.',
  },
  {
    name: 'useOptions',
    type: '(deps: TDeps) => { options: Option[]; loading: boolean }',
    description:
      'A hook source, the same shape as `useQueryOptions(...).fieldProps` from @letar/forms-query; called on every render with the current `deps`.',
  },
  {
    name: 'onCreate',
    type: '(search: string, ctx: { optimistic; deps: TDeps }) => Promise<CreatedOption | null>',
    description:
      '`ctx.deps` is a snapshot at the moment the action started: the create dialog gets the country that was selected on click.',
  },
  {
    name: 'onUpdate',
    type: '(option, ctx: { optimistic; deps: TDeps }) => Promise<UpdatedOption | null>',
    description: '`ctx.deps` — same snapshot as in onCreate. `onSettleError(info)` also gets `info.deps`.',
  },
]

/** Combobox: `deps` во всех источниках и действиях */
const COMBOBOX_PROPS: FieldPropInfo[] = [
  ...DEPENDENCY_PROPS,
  {
    name: 'loadOptions',
    type: '(search: string, ctx: { signal: AbortSignal; deps: TDeps }) => Promise<TData[]>',
    description:
      'Promise source. The request key is nonce + depsKey + search: a parent change aborts the previous request (`signal`) and only the last result is applied.',
  },
  {
    name: 'loadSelected',
    type: '(value: string, ctx: { signal: AbortSignal; deps: TDeps }) => Promise<TData | null>',
    description:
      'Resolve the label by ID when the selected record is missing from loadOptions. React shadcn supports both loaders since 0.44.0. In Chakra the cache key is `value`.',
  },
  {
    name: 'useQuery',
    type: '(search: string, deps: TDeps) => { data?: TData[]; isLoading?: boolean; isPlaceholderData?: boolean }',
    description:
      'Hook source: `deps` is the second argument. With `isPlaceholderData` (keepPreviousData) the field shows no options of ANOTHER parent after a parent change, '
      + 'while a search inside the same parent keeps the previous list. With @letar/forms-query: `fromSearchQuery((search, options, deps) => …)`, '
      + '`useLoaderQuery(key, load)` puts `deps` into the query key.',
  },
  {
    name: 'useSelected',
    type: '(value: string, deps: TDeps) => { data?: TData | null; isLoading?: boolean }',
    description:
      'Hook pair of `loadSelected`: `deps` is the second argument (`fromSelectedQuery((value, options, deps) => …)`).',
  },
  {
    name: 'onCreate',
    type: '(search: string, ctx: { optimistic; deps: TDeps }) => Promise<CreatedOption | null>',
    description:
      '`ctx.deps` is a snapshot at the moment the action started. A parent change while an optimistic create is pending drops the pending selection; '
      + 'the confirmed option lands only in the cache of the previous parent. Invalidate the right list: `useInvalidateAfter((ctx) => [["employees", ctx.deps.companyId]])`.',
  },
  {
    name: 'onUpdate',
    type: '(option, ctx: { optimistic; deps: TDeps }) => Promise<UpdatedOption | null>',
    description: '`ctx.deps` — same snapshot as in onCreate. `onSettleError(info)` also gets `info.deps`.',
  },
]

/** Number: скрытие степперов (@letar/forms >= 2.39.0) */
const NUMBER_PROPS: FieldPropInfo[] = [
  {
    name: 'hideControls',
    type: 'boolean',
    default: 'false',
    description:
      'Hide the +/- steppers: a plain input remains (inputMode="decimal"). For values that need no step (plot size in metres, weight). '
      + 'Without it, the steppers are 44x44 px on a coarse pointer (touch) and a narrow column on a fine one.',
  },
]

/** Дополнительные пропсы по короткому имени поля (в нижнем регистре) */
export const FIELD_EXTRA_PROPS: Record<string, FieldPropInfo[]> = {
  address: [
    {
      name: 'provider',
      type: 'AddressProvider',
      description:
        'Suggestion provider for this field. Takes precedence over the form-level addressProvider and the token fallback. Without any provider, manual entry remains available.',
    },
    {
      name: 'token',
      type: 'string',
      description:
        'Legacy DaData token. Used for DaData suggestions only when neither the field nor the form supplies a provider. Pass the token through app configuration.',
    },
    {
      name: 'locations',
      type: 'Array<{ region?: string; city?: string }>',
      description:
        'Optional location filters passed to the current provider. Entries are merged from left to right; later values override the same key. The provider decides how to apply the filters.',
    },
    {
      name: 'minChars',
      type: 'number',
      default: '3',
      description: 'Minimum query length before requesting suggestions. Manual entry works with shorter text.',
    },
    {
      name: 'debounceMs',
      type: 'number',
      default: '300',
      description: 'Delay in milliseconds before requesting suggestions after a change.',
    },
    {
      name: 'valueOnly',
      type: 'boolean',
      default: 'false',
      description:
        'True stores a string. False stores AddressValue: selecting a suggestion stores { value, data? }; manual edits store { value: text } and discard the previous provider data. Clearing updates the form immediately, and reset closes suggestions.',
    },
  ],
  schedule: [
    {
      name: 'days',
      type: 'DayOfWeek[]',
      default: 'all seven days',
      description: 'Days to render, in the supplied order. Hidden days remain in the stored schedule.',
    },
    {
      name: 'dayNames',
      type: 'Partial<Record<DayOfWeek, string>>',
      description: 'Overrides localized day names. Missing names use the form locale.',
    },
    {
      name: 'defaultSchedule',
      type: 'WeeklySchedule',
      default: 'Monday–Friday 09:00–18:00; Saturday and Sunday null',
      description:
        'Displayed when the field has no schedule. WeeklySchedule maps each day to { open, close } in HH:mm or null for a day off. To initialize submitted values, also set the form initialValue.',
    },
    {
      name: 'showCopyToWeekdays',
      type: 'boolean',
      default: 'true',
      description:
        'Copy Monday to visible Tuesday–Friday only. Requires visible Monday and at least one visible target; the button is disabled when Monday has no hours. Hidden days and weekends are preserved.',
    },
    {
      name: 'offLabel',
      type: 'string',
      description: 'Label for a day off. Defaults to the localized label.',
    },
    {
      name: 'copyToWeekdaysLabel',
      type: 'string',
      description:
        'Override the copy button label. By default it uses the localized target day name for one target, or a message about visible weekdays for multiple targets.',
    },
    {
      name: 'defaultOpenTime',
      type: 'string',
      default: '09:00',
      description: 'Opening time in HH:mm when the user enables a day.',
    },
    {
      name: 'defaultCloseTime',
      type: 'string',
      default: '18:00',
      description: 'Closing time in HH:mm when the user enables a day.',
    },
    {
      name: 'tooltip',
      type: 'FieldTooltipMeta',
      description: 'Optional tooltip attached to the schedule label.',
    },
  ],
  bankdetails: [
    {
      name: 'recipientType',
      type: "'individual' | 'entrepreneur' | 'company'",
      description: 'Required. Recipient type for the name and INN checks.',
    },
    {
      name: 'banks',
      type: 'readonly BankDirectoryEntry[]',
      description: 'Search a supplied directory by name, branch, BIK or correspondent account.',
    },
    {
      name: 'resolveBank',
      type: 'BankDetailsProps["resolveBank"]',
      description: 'Optional lookup by BIK with an AbortSignal. Manual entry remains available.',
    },
  ],
  plaintext: [
    {
      name: 'minHeight',
      type: 'string | number',
      default: '200px',
      description: 'Minimum height of the plain-text writing area.',
    },
    {
      name: 'borderless',
      type: 'boolean',
      default: 'false',
      description: 'Remove border and inner padding for a page editor.',
    },
    {
      name: 'hideLabel',
      type: 'boolean',
      default: 'false',
      description: 'Hide the visible label while keeping the accessible textbox name.',
    },
    {
      name: 'editorRef',
      type: 'Ref<PlainTextEditorHandle>',
      description:
        'Handle: undo, redo, insertText, replaceText, getText, getSelection, setSelection, breakHistory, captureSession, restoreSession, focus.',
    },
    {
      name: 'onHistoryChange',
      type: '(state: PlainTextHistoryState) => void',
      description: 'Receives canUndo/canRedo and undo/redo depths for toolbar buttons.',
    },
    {
      name: 'onTransaction',
      type: '(transaction: PlainTextTransaction) => void',
      description:
        'Text, selection, origin and history depths before/after a document change; for application history coordination.',
    },
    {
      name: 'onKeyboardHistory',
      type: '(direction: "undo" | "redo") => void',
      description: 'Override keyboard/native history navigation when an application coordinates multiple fields.',
    },
    {
      name: 'baselineKey',
      type: 'string | number',
      description: 'Change to establish a restored draft as the new baseline and clear editor undo/redo.',
    },
    {
      name: 'historyDepth',
      type: 'number',
      default: '50',
      description: 'ProseMirror history depth (1–100); it may temporarily retain up to 20 extra events before pruning.',
    },
  ],
  number: NUMBER_PROPS,
  select: SELECT_PROPS,
  combobox: COMBOBOX_PROPS,
}
