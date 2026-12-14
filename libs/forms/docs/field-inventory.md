# Поля форм и применение в проектах

14 декабря 2026 года · FM-065 и уточнение FM-097. Это срез кода, включая ещё не выпущенные изменения.

## Что уже можно использовать

- В [реестре Chakra](../src/lib/declarative/index.ts) 49 полей и 12 документов. Ещё четыре редактора подключаются через `createForm({ extraFields })`. [Справочник API](fields.md) описывает все 65 позиций.
- В 18 из 43 прикладных проектов найден прямой JSX для 39 позиций. В 25 есть упоминания `@letar/forms` или соседних пакетов семейства. Обёртки, генерация и другие синтаксисы в статистику прямого JSX не входят. Ноль не доказывает отсутствие потребности.
- Наиболее частые прямые применения — String, Textarea, Number и Select. У Currency уже есть хранение целых долей, у Signature — рисование, текст, PNG и SVG. Для рабочих часов есть Schedule. Для новых примеров сначала проверять готовую композицию.

## Как читать таблицу

«Пр.» — число прикладных проектов с прямым JSX. Демо и тест ведут к одному из найденных файлов Chakra. Тест означает упоминание компонента или профильный spec, включая интеграционные проверки. E2E означает найденный сценарий в [карте песочницы](../../../apps/form-develop-app-e2e/FIELDS.md) либо в дополнительных сценариях для [BankDetails](../../../apps/form-docs-e2e/src/bank-details.spec.ts), [RichText](../../../apps/form-develop-app-e2e/src/rich-text-demo.spec.ts) и [TableEditor](../../../apps/form-example-e2e/src/table-editor.spec.ts). Это статическая проверка наличия, результаты прогонов сюда не включены.

В последних четырёх столбцах ✓ означает найденный экспорт аналога из [React shadcn](../../forms-shadcn/src/index.ts), [Vue](../../forms-vue/src/index.ts), [Vue shadcn](../../forms-vue-shadcn/src/index.ts) или [Angular](../../forms-angular/src/index.ts). Точка означает, что подтверждения в этом источнике нет. Учтены FieldInput в Vue, FieldSegmentGroup и CreditCardField в React shadcn, суффикс Component и регистр сокращений в Angular. Равенство свойств, поведения и доступности проверяется отдельно.

### Form.Field

| Поле             | Пр. | Демо                                                                       | Тест                                                                                          | E2E | React shadcn | Vue | Vue shadcn | Angular |
| ---------------- | --: | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | --- | ------------ | --- | ---------- | ------- |
| Auto             |   3 | [демо](../../../apps/form-develop-app/src/app/auto-fields-demo/page.tsx)   | [тест](../src/lib/declarative/form-fields/auto/field-auto.spec.tsx)                           | ✓   | ✓            | ✓   | ✓          | ✓       |
| String           |  18 | [демо](../../../apps/form-docs/src/app/demo/string/page.tsx)               | [тест](../src/lib/declarative/form-fields/text/field-string.spec.tsx)                         | ✓   | ✓            | ✓   | ✓          | ✓       |
| Textarea         |  13 | [демо](../../../apps/form-docs/src/app/demo/i18n/page.tsx)                 | [тест](../src/lib/declarative/form-fields/text/field-textarea.spec.tsx)                       | ✓   | ✓            | ✓   | ✓          | ✓       |
| Password         |   9 | [демо](../../../apps/form-docs/src/app/demo/string/page.tsx)               | [тест](../src/lib/declarative/form-fields/text/field-password.spec.tsx)                       | ✓   | ✓            | ✓   | ✓          | ✓       |
| PasswordStrength |   0 | [демо](../../../apps/form-develop-app/src/app/auth-demo/page.tsx)          | [тест](../src/lib/declarative/form-fields/text/field-password-strength.spec.tsx)              | ✓   | ✓            | ✓   | ✓          | ✓       |
| MaskedInput      |   0 | [демо](../../../apps/form-develop-app/src/app/masked-demo/page.tsx)        | [тест](../src/lib/declarative/form-fields/text/field-masked-input.spec.tsx)                   | ✓   | ✓            | ✓   | ✓          | ✓       |
| Editable         |   0 | [демо](../../../apps/form-develop-app/src/app/fields-demo/page.tsx)        | [тест](../src/lib/declarative/form-fields/text/field-editable.spec.tsx)                       | ✓   | ✓            | ✓   | ✓          | ✓       |
| EditIntent       |   0 | [демо](../../../apps/form-develop-app/src/app/edit-intent-demo/page.tsx)   | [тест](../src/lib/declarative/form-fields/specialized/field-edit-intent.spec.tsx)             | ✓   | ✓            | ✓   | ✓          | ✓       |
| Slug             |   1 | [демо](../../../apps/form-develop-app/src/app/slug-demo/page.tsx)          | [тест](../src/lib/declarative/form-fields/text/field-slug.spec.tsx)                           | ✓   | ·            | ·   | ·          | ·       |
| Number           |  11 | [демо](../../../apps/form-docs/src/app/demo/number/page.tsx)               | [тест](../src/lib/declarative/form-fields/number/field-number.spec.tsx)                       | ✓   | ✓            | ✓   | ✓          | ✓       |
| NumberInput      |   5 | [демо](../../../apps/form-develop-app/src/app/numeric-demo/page.tsx)       | [тест](../src/lib/declarative/form-fields/number/field-number-input.spec.tsx)                 | ✓   | ✓            | ✓   | ✓          | ✓       |
| Currency         |   3 | [демо](../../../apps/form-docs/src/app/demo/number/page.tsx)               | [тест](../src/lib/declarative/form-fields/number/field-currency.spec.tsx)                     | ✓   | ✓            | ✓   | ✓          | ✓       |
| Percentage       |   2 | [демо](../../../apps/form-develop-app/src/app/numeric-demo/page.tsx)       | [тест](../src/lib/declarative/form-fields/number/field-percentage.spec.tsx)                   | ✓   | ✓            | ✓   | ✓          | ✓       |
| Slider           |   3 | [демо](../../../apps/form-develop-app/src/app/slider-demo/page.tsx)        | [тест](../src/lib/declarative/form-fields/number/field-slider.spec.tsx)                       | ✓   | ✓            | ✓   | ✓          | ✓       |
| Rating           |   4 | [демо](../../../apps/form-develop-app/src/app/rating-demo/page.tsx)        | [тест](../src/lib/declarative/form-fields/number/field-rating.spec.tsx)                       | ✓   | ✓            | ✓   | ✓          | ✓       |
| Date             |  10 | [демо](../../../apps/form-docs/src/app/demo/date/page.tsx)                 | [тест](../src/lib/declarative/form-fields/datetime/field-date.spec.tsx)                       | ✓   | ✓            | ✓   | ✓          | ✓       |
| DateRange        |   0 | [демо](../../../apps/form-develop-app/src/app/date-range-demo/page.tsx)    | [тест](../src/lib/declarative/form-fields/datetime/field-date-range.spec.tsx)                 | ✓   | ✓            | ✓   | ✓          | ✓       |
| DateTimePicker   |   4 | [демо](../../../apps/form-docs/src/app/demo/date/page.tsx)                 | [тест](../src/lib/declarative/form-fields/datetime/field-datetime-picker.spec.tsx)            | ✓   | ✓            | ✓   | ✓          | ✓       |
| Time             |   1 | [демо](../../../apps/form-docs/src/app/demo/date/page.tsx)                 | [тест](../src/lib/declarative/form-fields/datetime/field-time.spec.tsx)                       | ✓   | ✓            | ✓   | ✓          | ✓       |
| Duration         |   0 | [демо](../../../apps/form-develop-app/src/app/advanced-demo/page.tsx)      | [тест](../src/lib/declarative/form-fields/datetime/field-duration.spec.tsx)                   | ✓   | ✓            | ✓   | ✓          | ✓       |
| Schedule         |   1 | [демо](../../../apps/form-example/src/app/examples/schedule/page.tsx)      | [тест](../src/lib/declarative/form-fields/datetime/field-schedule.spec.tsx)                   | ✓   | ✓            | ✓   | ✓          | ✓       |
| Checkbox         |  11 | [демо](../../../apps/form-docs/src/app/demo/basic/page.tsx)                | [тест](../src/lib/declarative/form-fields/boolean/field-checkbox.spec.tsx)                    | ✓   | ✓            | ✓   | ✓          | ✓       |
| CheckboxCard     |   4 | [демо](../../../apps/form-develop-app/src/app/fields-demo/page.tsx)        | [тест](../src/lib/declarative/form-fields/selection/field-checkbox-card.spec.tsx)             | ✓   | ✓            | ✓   | ✓          | ✓       |
| Switch           |   7 | [демо](../../../apps/form-docs/src/app/demo/i18n/page.tsx)                 | [тест](../src/lib/declarative/form-fields/boolean/field-switch.spec.tsx)                      | ✓   | ✓            | ✓   | ✓          | ✓       |
| Select           |  12 | [демо](../../../apps/form-docs/src/app/demo/select/page.tsx)               | [тест](../src/lib/declarative/form-fields/selection/field-select.spec.tsx)                    | ✓   | ✓            | ✓   | ✓          | ✓       |
| NativeSelect     |   1 | [демо](../../../apps/form-example/src/app/examples/watch/page.tsx)         | [тест](../src/lib/declarative/form-fields/selection/field-native-select.spec.tsx)             | ✓   | ✓            | ✓   | ✓          | ✓       |
| CascadingSelect  |   0 | [демо](../../../apps/form-develop-app/src/app/select-demo/page.tsx)        | [тест](../src/lib/declarative/form-fields/selection/field-cascading-select-loads.spec.tsx)    | ✓   | ✓            | ✓   | ✓          | ✓       |
| Combobox         |   2 | [демо](../../../apps/form-develop-app/src/app/fields-demo/page.tsx)        | [тест](../src/lib/declarative/form-fields/selection/field-combobox.spec.tsx)                  | ✓   | ✓            | ✓   | ✓          | ✓       |
| Autocomplete     |   1 | [демо](../../../apps/form-develop-app/src/app/autocomplete-demo/page.tsx)  | [тест](../src/lib/declarative/form-fields/selection/field-autocomplete.spec.tsx)              | ✓   | ✓            | ✓   | ✓          | ✓       |
| Listbox          |   1 | [демо](../../../apps/form-develop-app/src/app/fields-demo/page.tsx)        | [тест](../src/lib/declarative/form-fields/selection/field-listbox.spec.tsx)                   | ✓   | ✓            | ✓   | ✓          | ✓       |
| RadioGroup       |   4 | [демо](../../../apps/form-docs/src/app/demo/select/page.tsx)               | [тест](../src/lib/declarative/form-fields/selection/field-radio-group.spec.tsx)               | ✓   | ✓            | ✓   | ✓          | ✓       |
| RadioCard        |   2 | [демо](../../../apps/form-develop-app/src/app/fields-demo/page.tsx)        | [тест](../src/lib/declarative/form-fields/selection/field-radio-card.spec.tsx)                | ✓   | ✓            | ✓   | ✓          | ✓       |
| SegmentedGroup   |   2 | [демо](../../../apps/form-develop-app/src/app/when-demo/page.tsx)          | [тест](../src/lib/declarative/form-fields/selection/field-segmented-group.spec.tsx)           | ✓   | ✓            | ✓   | ✓          | ✓       |
| Tags             |   3 | [демо](../../../apps/form-develop-app/src/app/tags-demo/page.tsx)          | [тест](../src/lib/declarative/form-fields/selection/field-tags.spec.tsx)                      | ✓   | ✓            | ✓   | ✓          | ✓       |
| Phone            |   7 | [демо](../../../apps/form-docs/src/app/demo/groups/page.tsx)               | [тест](../src/lib/declarative/form-fields/specialized/field-phone.spec.tsx)                   | ✓   | ✓            | ✓   | ✓          | ✓       |
| Address          |   3 | [демо](../../../apps/form-develop-app/src/app/advanced-demo/page.tsx)      | [тест](../src/lib/declarative/form-fields/specialized/field-address.spec.tsx)                 | ✓   | ✓            | ✓   | ✓          | ✓       |
| City             |   2 | [демо](../../../apps/form-develop-app/src/app/city-demo/page.tsx)          | [тест](../src/lib/declarative/form-fields/specialized/field-city.spec.tsx)                    | ✓   | ✓            | ✓   | ✓          | ✓       |
| PinInput         |   1 | [демо](../../../apps/form-develop-app/src/app/pin-input-demo/page.tsx)     | [тест](../src/lib/declarative/form-fields/specialized/field-pin-input.spec.tsx)               | ✓   | ✓            | ✓   | ✓          | ✓       |
| OTPInput         |   1 | [демо](../../../apps/form-develop-app/src/app/auth-demo/page.tsx)          | [тест](../src/lib/declarative/form-fields/specialized/field-otp-input.spec.tsx)               | ✓   | ✓            | ✓   | ✓          | ✓       |
| ColorPicker      |   0 | [демо](../../../apps/form-docs/src/app/demo/specialized/page.tsx)          | [тест](../src/lib/declarative/form-fields/specialized/field-color-picker.spec.tsx)            | ✓   | ✓            | ✓   | ✓          | ✓       |
| FileUpload       |   1 | [демо](../../../apps/form-develop-app/src/app/file-upload-demo/page.tsx)   | [тест](../src/lib/declarative/form-fields/specialized/field-file-upload.spec.tsx)             | ✓   | ✓            | ✓   | ✓          | ✓       |
| Signature        |   0 | [демо](../../../apps/form-docs/src/app/demo/signature/page.tsx)            | [тест](../src/lib/declarative/form-fields/specialized/__tests__/field-signature.spec.tsx)     | ✓   | ✓            | ✓   | ✓          | ✓       |
| MatrixChoice     |   0 | [демо](../../../apps/form-docs/src/app/demo/matrix-choice/page.tsx)        | [тест](../src/lib/declarative/form-fields/selection/field-matrix-choice.spec.tsx)             | ✓   | ✓            | ✓   | ✓          | ✓       |
| ImageChoice      |   0 | [демо](../../../apps/form-develop-app/src/app/survey-fields-demo/page.tsx) | [тест](../src/lib/declarative/form-fields/selection/field-image-choice.spec.tsx)              | ✓   | ✓            | ✓   | ✓          | ✓       |
| Likert           |   0 | [демо](../../../apps/form-example/src/app/examples/recipes/page.tsx)       | [тест](../src/lib/declarative/form-fields/selection/field-likert.spec.tsx)                    | ✓   | ✓            | ✓   | ✓          | ✓       |
| YesNo            |   0 | [демо](../../../apps/form-develop-app/src/app/survey-fields-demo/page.tsx) | [тест](../src/lib/declarative/form-fields/selection/field-yes-no.spec.tsx)                    | ✓   | ✓            | ✓   | ✓          | ✓       |
| Hidden           |   1 | [демо](../../../apps/form-docs/src/app/demo/utility/page.tsx)              | [тест](../src/lib/declarative/form-fields/utility/field-hidden.spec.tsx)                      | ✓   | ✓            | ✓   | ✓          | ✓       |
| Calculated       |   0 | [демо](../../../apps/form-docs/src/app/demo/calculated/page.tsx)           | [тест](../src/lib/declarative/form-fields/utility/field-calculated.spec.tsx)                  | ✓   | ✓            | ✓   | ✓          | ✓       |
| CreditCard       |   0 | [демо](../../../apps/form-docs/src/app/demo/credit-card/page.tsx)          | [тест](../src/lib/declarative/form-fields/specialized/__tests__/compound-field-i18n.spec.tsx) | ✓   | ✓            | ✓   | ✓          | ✓       |

### Form.Document

| Поле             | Пр. | Демо                                                                   | Тест                                                                         | E2E | React shadcn | Vue | Vue shadcn | Angular |
| ---------------- | --: | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------- | --- | ------------ | --- | ---------- | ------- |
| BankDetails      |   0 | [демо](../demo/bank-details-demo.tsx)                                  | [тест](../src/lib/declarative/form-fields/document/bank-details.spec.tsx)    | ✓   | ·            | ·   | ·          | ·       |
| INN              |   1 | [демо](../../../apps/form-docs/src/app/demo/documents/page.tsx)        | [тест](../src/lib/declarative/form-fields/document/document-fields.spec.tsx) | ✓   | ✓            | ✓   | ✓          | ✓       |
| KPP              |   1 | [демо](../../../apps/form-docs/src/app/demo/documents/page.tsx)        | [тест](../src/lib/declarative/form-fields/document/document-fields.spec.tsx) | ✓   | ✓            | ✓   | ✓          | ✓       |
| OGRN             |   0 | [демо](../../../apps/form-docs/src/app/demo/documents/page.tsx)        | [тест](../src/lib/declarative/form-fields/document/document-fields.spec.tsx) | ✓   | ✓            | ✓   | ✓          | ✓       |
| BIK              |   0 | [демо](../../../apps/form-docs/src/app/demo/documents/page.tsx)        | [тест](../src/lib/declarative/form-fields/document/document-fields.spec.tsx) | ✓   | ✓            | ✓   | ✓          | ✓       |
| BankAccount      |   0 | [демо](../../../apps/form-develop-app/src/app/documents-demo/page.tsx) | [тест](../src/lib/declarative/form-fields/document/document-fields.spec.tsx) | ✓   | ✓            | ✓   | ✓          | ✓       |
| CorrAccount      |   0 | [демо](../../../apps/form-develop-app/src/app/documents-demo/page.tsx) | [тест](../src/lib/declarative/form-fields/document/document-fields.spec.tsx) | ✓   | ✓            | ✓   | ✓          | ✓       |
| SNILS            |   0 | [демо](../../../apps/form-docs/src/app/demo/documents/page.tsx)        | [тест](../src/lib/declarative/form-fields/document/document-fields.spec.tsx) | ✓   | ✓            | ✓   | ✓          | ✓       |
| Passport         |   0 | [демо](../../../apps/form-docs/src/app/demo/documents/page.tsx)        | [тест](../src/lib/declarative/form-fields/document/document-fields.spec.tsx) | ✓   | ✓            | ✓   | ✓          | ✓       |
| ForeignPassport  |   0 | [демо](../../../apps/form-develop-app/src/app/documents-demo/page.tsx) | [тест](../src/lib/declarative/form-fields/document/document-fields.spec.tsx) | ✓   | ·            | ✓   | ✓          | ✓       |
| DepartmentCode   |   0 | [демо](../../../apps/form-develop-app/src/app/documents-demo/page.tsx) | [тест](../src/lib/declarative/form-fields/document/document-fields.spec.tsx) | ✓   | ·            | ✓   | ✓          | ✓       |
| BirthCertificate |   0 | [демо](../../../apps/form-develop-app/src/app/documents-demo/page.tsx) | [тест](../src/lib/declarative/form-fields/document/document-fields.spec.tsx) | ✓   | ·            | ✓   | ✓          | ✓       |

### Подключаемые поля

| Поле        | Пр. | Демо                                                                   | Тест                                                                      | E2E | React shadcn | Vue | Vue shadcn | Angular |
| ----------- | --: | ---------------------------------------------------------------------- | ------------------------------------------------------------------------- | --- | ------------ | --- | ---------- | ------- |
| PlainText   |   1 | [демо](../../../apps/form-docs/src/app/demo/plain-text/page.tsx)       | [тест](../src/lib/declarative/form-fields/text/field-plain-text.spec.tsx) | ·   | ·            | ·   | ·          | ·       |
| RichText    |   1 | [демо](../../../apps/form-develop-app/src/app/rich-text-demo/page.tsx) | [тест](../src/lib/declarative/form-fields/text/field-rich-text.spec.tsx)  | ✓   | ✓            | ✓   | ✓          | ✓       |
| DataGrid    |   0 | [демо](../../../apps/form-develop-app/src/app/data-grid-demo/page.tsx) | [тест](../src/lib/declarative/form-fields/table/field-data-grid.spec.tsx) | ·   | ✓            | ✓   | ✓          | ✓       |
| TableEditor |   1 | [демо](../../../apps/form-docs/src/app/demo/table-editor/page.tsx)     | [тест](../src/lib/declarative/form-fields/table/table-i18n.spec.tsx)      | ✓   | ✓            | ✓   | ✓          | ✓       |

## Решения по повторному использованию

| Сценарий                       | Что уже найдено                                                           | Что делать дальше                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Адрес и город                  | Address, City и отдельные варианты для адреса, района и города            | Проверить ручной ввод после выбора и сброс, затем связать структурированные данные. FM-066, FM-073 |
| График работы                  | Schedule, локальные редакторы графика и перерывов                         | Локализовать сообщение, отдельно спроектировать интервалы. FM-067, FM-075                          |
| Регистрационный номер          | PlateNumber и самостоятельный ввод                                        | Согласовать перенос валидатора и поля. FM-069                                                      |
| Владелец и зоны работы         | VehicleOwner, WorkingAreas                                                | Сравнить с SegmentedGroup, City и зависимым выбором. Справочники оставить у потребителя. FM-078    |
| Фото                           | PhotoUpload, загрузчики аватаров и галерей, FileUpload, image-upload      | Сопоставить жизненный цикл файлов. FM-077                                                          |
| Системный диалог и качество    | FolderPath, CqSlider                                                      | Проверить рецепты для extraFields и Slider, изолировать зависимость от среды. FM-078               |
| Путь страницы                  | Slug, локальные SlugInput и SlugField                                     | Сопоставить режимы синхронизации, проверить доступность URL. FM-076                                |
| Денежные суммы, время и ссылки | Currency, DateRange, Duration, редакторы сумм, периодов и ссылок          | Начать с рецептов, проверить точность и форматы. FM-085, FM-089, FM-090                            |
| Связи и документы              | BankDetails, Slug, Calculated, CascadingSelect и поля документов          | Приватность, провайдеры, вставка, организации и новые группы. FM-070–074, FM-080–083               |
| Единицы, зоны, карта и цвет    | NumberInput, Calculated, Combobox, Address, ColorPicker                   | Проверить составные сценарии до расширения API. FM-084, FM-086–088                                 |
| Сводка и история               | Watch, Subscribe, Steps, useFormHistory, HistoryControls                  | Предпросмотр, возврат к полю, частичное восстановление. FM-091–092                                 |
| Инструменты                    | DebugValues, плагин TanStack Form Devtools, Form.Builder, тестовые данные | Проверить инспектор, диагностику, экспорт TSX и воспроизводимые наборы. FM-093–096                 |
| Паритет и покрытие             | По 62 аналога в Vue, Vue shadcn и Angular, 59 в React shadcn              | Проверить ограничения и приоритет портирования, уточнить E2E редакторов. FM-068, FM-079            |

## Границы и повторная проверка

1. Получить корни через `nx graph --file=.claude/artifacts/fm-graph.json`, сверить с `git config -f .gitmodules --get-regexp path` и `git submodule status`. Проверены 162 корня Nx (74 под apps, 86 под libs и два прочих), включая 22 развёрнутых подмодуля. Ещё один прикладной проект отсутствовал в графе. Для него в FM-097 отдельно проверены прямые вызовы JSX и импорты в закреплённой ревизии локальной базы Git. У двух корней нет файлов выбранных форматов.
2. Обойти файлы Git с учётом неигнорируемых новых файлов во всех репозиториях. Привязать к ближайшему корню. В первоначальный срез рабочего дерева вошли 13 509 файлов JS, TS, JSX, TSX, MJS, MTS, Vue, HTML, Svelte, Astro и MDX без деклараций, generated, dist, coverage и сборок Next. Отделить тесты, истории и MDX от применения.
3. Искать регистрации extraFields, extraSelects и lazySelects, компоненты ввода по именам и базовые контролы. 731 файл-кандидат по именам включает служебный код, редакторы и совпадения вне форм. Для числа проектов считать только открывающие JSX-узлы вида `<Имя.Field.X>` и `<Имя.Document.X>` через TypeScript. Исключить E2E и проекты с префиксом `apps/form-`. Имена сверять с реестром. Динамические имена, алиасы и косвенные вызовы требуют ручной проверки.
4. Для сверки столбца «Пр.» после обновления графа выполнить `node .agents/skills/forms-dev/scripts/count-fields.cjs`. Проверить поля archived и missing. Подробный результат с приватными путями хранить только локально.
5. Повторно сверить точки входа, примеры, тесты и ссылки. При переносе из приложения согласовать контракт с владельцем. Локальные пути и сведения о закрытых проектах в публичные карточки не переносить.

Очередь по этому срезу — `bun scripts/tasks.mjs list forms --area inventory`. Сложные предложения требуют проработки до реализации. Статус idea не означает принятия публичного API.
