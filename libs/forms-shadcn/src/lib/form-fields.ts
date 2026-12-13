import { CreditCardField } from './fields/credit-card'
import { FieldAddress } from './fields/field-address'
import { FieldAuto } from './fields/field-auto'
import { FieldAutocomplete } from './fields/field-autocomplete'
import { FieldBankAccount, FieldCorrAccount } from './fields/field-bank-account'
import { FieldBIK } from './fields/field-bik'
import { FieldCascadingSelect } from './fields/field-cascading-select'
import { FieldCheckbox } from './fields/field-checkbox'
import { FieldCheckboxCard } from './fields/field-checkbox-card'
import { FieldCity } from './fields/field-city'
import { FieldColorPicker } from './fields/field-color-picker'
import { FieldCombobox } from './fields/field-combobox'
import { FieldCurrency } from './fields/field-currency'
import { FieldDataGrid } from './fields/field-data-grid'
import { FieldDate } from './fields/field-date'
import { FieldDateRange } from './fields/field-date-range'
import { FieldDateTimePicker } from './fields/field-datetime-picker'
import { FieldDuration } from './fields/field-duration'
import { FieldEditIntent } from './fields/field-edit-intent'
import { FieldEditable } from './fields/field-editable'
import { FieldFileUpload } from './fields/field-file-upload'
import { FieldHidden } from './fields/field-hidden'
import { FieldImageChoice } from './fields/field-image-choice'
import { FieldINN } from './fields/field-inn'
import { FieldKPP } from './fields/field-kpp'
import { FieldLikert } from './fields/field-likert'
import { FieldListbox } from './fields/field-listbox'
import { FieldMaskedInput } from './fields/field-masked-input'
import { FieldMatrixChoice } from './fields/field-matrix-choice'
import { FieldNativeSelect } from './fields/field-native-select'
import { FieldNumber } from './fields/field-number'
import { FieldNumberInput } from './fields/field-number-input'
import { FieldOGRN } from './fields/field-ogrn'
import { FieldOTPInput } from './fields/field-otp-input'
import { FieldPassport } from './fields/field-passport'
import { FieldPassword } from './fields/field-password'
import { FieldPasswordStrength } from './fields/field-password-strength'
import { FieldPercentage } from './fields/field-percentage'
import { FieldPhone } from './fields/field-phone'
import { FieldPinInput } from './fields/field-pin-input'
import { FieldRadioCard } from './fields/field-radio-card'
import { FieldRadioGroup } from './fields/field-radio-group'
import { FieldRating } from './fields/field-rating'
import { FieldRichText } from './fields/field-rich-text'
import { FieldSchedule } from './fields/field-schedule'
import { FieldSegmentGroup } from './fields/field-segment-group'
import { FieldSelect } from './fields/field-select'
import { FieldSignature } from './fields/field-signature'
import { FieldSlider } from './fields/field-slider'
import { FieldSNILS } from './fields/field-snils'
import { FieldString } from './fields/field-string'
import { FieldSwitch } from './fields/field-switch'
import { FieldTags } from './fields/field-tags'
import { FieldTextarea } from './fields/field-textarea'
import { FieldTime } from './fields/field-time'
import { FieldYesNo } from './fields/field-yes-no'
import { FieldTableEditor } from './table'

export const formFields = {
  Address: FieldAddress,
  Auto: FieldAuto,
  Autocomplete: FieldAutocomplete,
  BIK: FieldBIK,
  BankAccount: FieldBankAccount,
  CascadingSelect: FieldCascadingSelect,
  Checkbox: FieldCheckbox,
  CheckboxCard: FieldCheckboxCard,
  City: FieldCity,
  ColorPicker: FieldColorPicker,
  Combobox: FieldCombobox,
  CorrAccount: FieldCorrAccount,
  CreditCard: CreditCardField,
  Currency: FieldCurrency,
  DataGrid: FieldDataGrid,
  Date: FieldDate,
  DateRange: FieldDateRange,
  DateTimePicker: FieldDateTimePicker,
  Duration: FieldDuration,
  EditIntent: FieldEditIntent,
  Editable: FieldEditable,
  FileUpload: FieldFileUpload,
  Hidden: FieldHidden,
  INN: FieldINN,
  ImageChoice: FieldImageChoice,
  KPP: FieldKPP,
  Likert: FieldLikert,
  Listbox: FieldListbox,
  MaskedInput: FieldMaskedInput,
  MatrixChoice: FieldMatrixChoice,
  NativeSelect: FieldNativeSelect,
  Number: FieldNumber,
  NumberInput: FieldNumberInput,
  OGRN: FieldOGRN,
  OTPInput: FieldOTPInput,
  Passport: FieldPassport,
  Password: FieldPassword,
  PasswordStrength: FieldPasswordStrength,
  Percentage: FieldPercentage,
  Phone: FieldPhone,
  PinInput: FieldPinInput,
  RadioCard: FieldRadioCard,
  RadioGroup: FieldRadioGroup,
  Rating: FieldRating,
  RichText: FieldRichText,
  SNILS: FieldSNILS,
  Schedule: FieldSchedule,
  SegmentGroup: FieldSegmentGroup,
  Select: FieldSelect,
  Signature: FieldSignature,
  Slider: FieldSlider,
  String: FieldString,
  Switch: FieldSwitch,
  TableEditor: FieldTableEditor,
  Tags: FieldTags,
  Textarea: FieldTextarea,
  Time: FieldTime,
  YesNo: FieldYesNo,
}
