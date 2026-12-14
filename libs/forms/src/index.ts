export type {
  BankDetailsProps,
  BankDetailsValue,
  BankDirectoryEntry,
  BankLookupResult,
} from './lib/declarative/form-fields/document/bank-details'
// Form hook and contexts
export {
  fieldContext,
  formContext,
  useFieldContext,
  useFormContext,
  useTypedFormContext,
  useTypedFormSubscribe,
} from './lib/context'
export { useAppForm, withForm } from './lib/form-hook'

// Base form components (for naming/grouping)
export { FormField, type FormFieldContextValue, type FormFieldProps, useFormField } from './lib/form-field'
export { FormGroup, type FormGroupContextValue, type FormGroupProps, useFormGroup } from './lib/form-group'

// Components with TanStack Form integration
export {
  TanStackFormField,
  type TanStackFormFieldContextValue,
  type TanStackFormFieldProps,
  useTanStackFormField,
} from './lib/tanstack-form-field'

// Components with Chakra UI integration
export { ChakraFormField, type ChakraFormFieldProps } from './lib/chakra-form-field'

// Array field components
export {
  FormGroupList,
  type FormGroupListContextValue,
  FormGroupListItem,
  type FormGroupListItemContextValue,
  type FormGroupListItemProps,
  type FormGroupListProps,
  useFormGroupList,
  useFormGroupListItem,
} from './lib/form-group-list'

// Types
export type { DeepKeys, DeepValue, FieldApi, FormApi, LegacyFieldProps } from './lib/types'

// Declarative forms API
export {
  booleanMeta,
  ButtonSubmit,
  commonMeta,
  createForm,
  dateMeta,
  DeclarativeFormContext,
  enumMeta,
  FieldCombobox,
  FieldListbox,
  FieldNumber,
  FieldSegmentedGroup,
  FieldSelect,
  FieldString,
  Form,
  FormGroupDeclarative,
  FormGroupListDeclarative,
  // State management helpers
  FormSubscribe,
  FormUrlSync,
  getActiveUrlSyncFields,
  isDefaultValue,
  numberMeta,
  // Relation field provider
  RelationFieldProvider,
  // Metadata helpers
  relationMeta,
  textMeta,
  useActionFormErrors,
  useActiveFiltersCount,
  useDeclarativeField,
  useDeclarativeForm,
  useDeclarativeFormOptional,
  useFormRef,
  useFormRegistry,
  useFormServerAction,
  useFormUrlSync,
  useRelationFieldContext,
  useRelationOptions,
  withRelations,
  // Enrich schema with UI metadata
  withUIMeta,
  withUIMetaDeep,
} from './lib/declarative'

export type { FormSubscribeProps, FormUrlSyncOptions, FormUrlSyncProps } from './lib/declarative'
export type { FormServerActionToaster, UseFormServerActionOptions, UseFormServerActionResult } from './lib/declarative'
export type { FormRegistry } from './lib/declarative'
export {
  type AddressFieldProps,
  type AddressProvider,
  type AddressValue,
  createDaDataProvider,
} from './lib/declarative'
export { ProviderAutofillReview, type ProviderAutofillReviewProps } from './lib/declarative/autofill-review'
export type { FormErrorFieldNavigation, FormErrorsProps } from './lib/declarative/form-errors'
export {
  readWeeklySchedule,
  type ScheduleInterval,
  type ScheduleIntervalIssue,
  type ScheduleIntervalsDay,
  type ScheduleIntervalsWeek,
  type ScheduleIntervalTarget,
  validateScheduleIntervals,
  writeWeeklySchedule,
} from './lib/declarative/form-fields/datetime/schedule-intervals'
export {
  ScheduleIntervalsField,
  type ScheduleIntervalsFieldProps,
} from './lib/declarative/form-fields/datetime/schedule-intervals-field'
export {
  type FormPersistenceConfig,
  type FormPersistenceFailure,
  type FormPersistenceResult,
  type FormPersistenceStatus,
  useFormPersistence,
} from './lib/declarative/form-persistence'

// Текст опции для окон приложения: `label` может быть ReactNode, `textValue` и `value` — запасные варианты
export { getOptionText } from '@letar/forms-core/uikit'

// Зависимые (каскадные) поля выбора: `dependsOn`, `deps` в загрузчиках и действиях (этап З, §18)
export { useFieldDeps } from './lib/declarative'
export type {
  ComboboxFieldBaseProps,
  ComboboxSource,
  DependentFieldProps,
  FieldDeps,
  FieldDepsState,
  LoadContext,
  LoadOptionsFn,
  LoadSelectedFn,
  OptionsSourceProps,
  SelectFieldBaseProps,
  SelectionActionContext,
  SelectSource,
  SettleErrorInfo,
} from './lib/declarative'

export type {
  BaseFieldProps,
  ComboboxFieldProps,
  ComboboxOption,
  DeclarativeFormContextValue,
  DeepUIMetaConfig,
  ExtendedForm,
  FieldChangeApi,
  FieldTooltipMeta,
  FieldUIMeta,
  FormApiConfig,
  FormApiResult,
  FormApiState,
  FormDividerProps,
  FormGroupDeclarativeProps,
  FormGroupListDeclarativeProps,
  FormInfoBlockProps,
  FormProps,
  FormPropsWithApi,
  FormRegistryCheck,
  FormRegistryUnregistered,
  FormWatchProps,
  HiddenFieldProps,
  ListboxFieldProps,
  ListboxOption,
  NumberFieldProps,
  OnFieldChangeMap,
  // Relation provider types
  QueryHookResult,
  RelationConfig,
  RelationFieldConfig,
  RelationFieldContextValue,
  RelationOption,
  RelationState,
  SegmentedGroupFieldProps,
  SegmentedGroupOption,
  SelectFieldProps,
  SelectionFieldType,
  SelectOption,
  StringFieldProps,
  SubmitButtonProps,
  UIMetaConfig,
  UseCreateHook,
  UseQueryHook,
  UseUpdateHook,
} from './lib/declarative'

export {
  type CalculatedFieldProps,
  type FieldActionsResult,
  FieldCalculated,
  FieldHidden,
  FormDivider,
  FormInfoBlock,
  FormWatch,
  useFieldActions,
  useFormApi,
  useFormStepsContext,
} from './lib/declarative'

// Hooks for async search (Combobox, Autocomplete)
export { createAsyncActionQuery, useAsyncActionQuery, useAsyncSearch, useDebounce } from './lib/declarative'
export type { AsyncQueryFn, AsyncQueryResult, UseAsyncSearchOptions, UseAsyncSearchResult } from './lib/declarative'

// Справочник городов России: `matchCity` сопоставляет свободный текст с городом справочника
export { type CityEntry, type CityMatch, loadCities, matchCity, matchCityIn, searchCities } from './lib/declarative'

// Field UI components
export { FieldLabel, type FieldLabelProps, FieldTooltip, type FieldTooltipProps } from './lib/declarative'

// Context utilities
export {
  createNamedGroupContext,
  createSafeContext,
  type NamedGroupContextValue,
  type SafeContextResult,
} from './lib/contexts'

// Offline support
export {
  FormOfflineIndicator,
  FormSyncStatus,
  OfflineSensitiveFieldsError,
  SENSITIVE_FIELDS_OFFLINE_CODE,
  useOfflineForm,
  useOfflineStatus,
  useSyncQueue,
} from './lib/offline'

export type {
  FormOfflineConfig,
  OfflineIndicatorProps,
  OfflineSubmitErrorCode,
  OfflineSubmitResult,
  SyncAction,
  SyncActionType,
  SyncStatusProps,
  UseOfflineFormOptions,
  UseOfflineFormResult,
  UseSyncQueueResult,
} from './lib/offline'

// i18n support
export { FormI18nProvider, getLocalizedValue, useFormI18n, useLocalizedOptions } from './lib/i18n'

export type { LocalizableOption, TranslateFunction, TranslateParams } from './lib/i18n'

// Security utilities
export {
  parseFileSize,
  processFileWithSecurity,
  sanitizeFileName,
  useRateLimit,
  validateMimeType,
} from './lib/declarative'
export type { FileSecurityConfig, FileSecurityResult, RateLimitConfig, RateLimitState } from './lib/declarative'

// Conversational Mode
export { ConversationalMode, useConversationalState } from './lib/declarative'
export type { ConversationalModeProps, ConversationalState } from './lib/declarative'

// Autosave
export { AutosaveIndicator, useFormAutosave } from './lib/declarative'
export type {
  AutosaveIndicatorProps,
  AutosaveStatus,
  FormAutosaveConfig,
  UseFormAutosaveResult,
} from './lib/declarative'

// URL Prefill
export { generatePrefillUrl, useUrlPrefill } from './lib/declarative/use-url-prefill'
export type { UrlPrefillOptions } from './lib/declarative/use-url-prefill'

// Form Templates
export { FormFromTemplate, templates } from './lib/declarative'
export type { FormFromTemplateProps, FormTemplate } from './lib/declarative'

// CAPTCHA (Turnstile / reCAPTCHA / hCaptcha)
export { CAPTCHA_TOKEN_FIELD, CaptchaContext, CaptchaField, useCaptchaConfig } from './lib/captcha'
export type {
  CaptchaConfig,
  CaptchaFieldProps,
  CaptchaProvider,
  CaptchaSize,
  CaptchaTheme,
  CaptchaVerifyOptions,
  CaptchaVerifyResult,
} from './lib/captcha'

// Серверная верификация CAPTCHA (server-only, физически в src/server/ — граница
// no-restricted-imports от случайной утечки React в серверный код)
export { verifyCaptcha } from './server/captcha/verify'

// CreditCard (форматирование, валидация, определение бренда)
export {
  CardBrandIcon,
  CreditCardField,
  creditCardSchema,
  detectBrand,
  formatCardNumber,
  formatExpiry,
  isExpiryValid,
  luhn,
} from './lib/declarative/form-fields/specialized/credit-card'
export type {
  CardBrand,
  CardBrandInfo,
  CreditCardFieldProps,
  CreditCardLayout,
} from './lib/declarative/form-fields/specialized/credit-card'

// Server Error Mapping (Prisma, ZenStack, Zod, ActionResult) — физически в src/server/
export {
  actionFailure,
  ActionFailureError,
  applyServerErrors,
  catchActionFailure,
  isActionFailure,
  isDbErrorCode,
  isFkViolation,
  isUniqueViolation,
  mapServerErrors,
  unwrapActionResult,
  UserFacingError,
} from './server/server-errors'
export type {
  ActionFailure,
  ActionResultError,
  CatchActionFailureOptions,
  FieldError,
  FieldErrorMap,
  MappedServerErrors,
  MapServerErrorsConfig,
  PrismaError,
  ZenStackError,
  ZodFlatError,
} from './server/server-errors'

// Form History (Undo/Redo)
export { HistoryControls, useFormHistory } from './lib/history'
export type {
  FormHistoryComparison,
  FormHistoryConfig,
  FormHistoryRestoreOptions,
  FormHistoryRestoreResult,
  FormHistoryTarget,
  HistoryControlsProps,
  HistoryEntry,
  UseFormHistoryResult,
} from './lib/history'

export { useFormStoreSubscribe } from './lib/utils'

// Form Analytics (field-level tracking, drop-off, completion)
export {
  AnalyticsPanel,
  createGtagAdapter,
  createPostHogAdapter,
  createUmamiAdapter,
  createYandexMetrikaAdapter,
  useFormAnalytics,
} from './lib/analytics'
export type {
  AnalyticsAdapter,
  AnalyticsPanelProps,
  FieldAnalytics,
  FormAnalyticsConfig,
  FormAnalyticsEvent,
  UseFormAnalyticsResult,
} from './lib/analytics'

// ReadOnly View
export { FormReadOnlyView } from './lib/declarative/form-readonly-view'
export type { FormReadOnlyViewProps } from './lib/declarative/form-readonly-view'

// Skeleton (loading state)
export { FormSkeleton } from './lib/declarative/form-skeleton'
export type { FormSkeletonProps } from './lib/declarative/form-skeleton'

// Comparison (diff-view)
export { FormComparison } from './lib/declarative/form-comparison'
export type { FormComparisonProps } from './lib/declarative/form-comparison'

// DependsOn (каскадный рендеринг)
export { FormDependsOn } from './lib/declarative/form-depends-on'
export type { FormDependsOnProps } from './lib/declarative/form-depends-on'
