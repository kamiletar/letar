# Браузерные проверки полей

Срез на 14 декабря 2026 года. Граница проверки — 49 компонентов `Form.Field` и 11 компонентов
`Form.Document` из `FormFieldComponents` и `FormComponent` в библиотеке Chakra.
В таблице указаны файлы внутри `src`. Включение файла в матрицу означает наличие сценария.
Результаты конкретного запуска записываются отдельно в FM-012. Сценарии с реальными внешними
сервисами и плагины `extraFields` проверяются у потребителей.

| Компоненты                                                                                                                 | Сценарий                  |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| String, Textarea, Password, Number, Date, Time, Checkbox, Switch, RadioGroup                                               | fields-demo.spec.ts       |
| Select, Combobox, Listbox, RadioCard, CheckboxCard, SegmentedGroup, ColorPicker, Editable, Schedule                        | fields-demo.spec.ts       |
| PasswordStrength, OTPInput                                                                                                 | auth-demo.spec.ts         |
| Address, Duration, DateTimePicker                                                                                          | advanced-demo.spec.ts     |
| NativeSelect, CascadingSelect                                                                                              | select-demo.spec.ts       |
| NumberInput, Currency, Percentage                                                                                          | numeric-demo.spec.ts      |
| Phone, MaskedInput                                                                                                         | masked-demo.spec.ts       |
| Autocomplete                                                                                                               | autocomplete-demo.spec.ts |
| Tags                                                                                                                       | tags-demo.spec.ts         |
| Slider                                                                                                                     | slider-demo.spec.ts       |
| Rating                                                                                                                     | rating-demo.spec.ts       |
| PinInput                                                                                                                   | pin-input-demo.spec.ts    |
| FileUpload                                                                                                                 | file-upload-demo.spec.ts  |
| DateRange                                                                                                                  | date-range-demo.spec.ts   |
| EditIntent, Slug, ImageChoice, Likert, YesNo, MatrixChoice, Calculated, Hidden, Auto, CreditCard, Signature                | field-behavior.spec.ts    |
| City, повторные проверки Phone и DateTimePicker                                                                            | documents-demo.spec.ts    |
| Document.INN, KPP, OGRN, BIK, BankAccount, CorrAccount, SNILS, Passport, ForeignPassport, DepartmentCode, BirthCertificate | documents-demo.spec.ts    |

## Повторная проверка

Запустите демо и задайте `BASE_URL` с адресом его локального сервера. Для новых сценариев
используйте `nx e2e form-develop-app-e2e -- documents-demo.spec.ts field-behavior.spec.ts --project=chromium --project=webkit --workers=1`.
У города важно дождаться изменения выдачи после ввода. Санкт-Петербург виден уже в начальном списке.
У нативной даты число нажатий Tab зависит от браузера и локали.
