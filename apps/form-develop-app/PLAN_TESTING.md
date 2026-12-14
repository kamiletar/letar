# План тестирования — Form Develop App

## Статистика

FM-075: [браузерный сценарий](../form-develop-app-e2e/src/schedule-intervals-demo.spec.ts)
проверяет чтение старого расписания, конфликт воскресенья и понедельника, удаление интервала
с клавиатуры, сохранение скрытой среды и отсутствие горизонтальной прокрутки при ширине 375 px.

FM-032: `plain-text-controller.spec.ts` и `field-plain-text.spec.tsx` проверяют текст,
выделение, историю, clipboard/IME, baseline, перенос сессии, интеграцию с формой
и запрет внешней клавиатурной отмены при readOnly/disabled.

FM-026: регрессии DirtyGuard в `libs/forms/src/lib/declarative/dirty-guard-accessibility.spec.tsx`
проверяют отсутствие submit у обеих кнопок в валидной форме, отдельное сохранение, фокус,
Tab/Shift+Tab, Escape, очистку обработчиков и работу без Chakra-провайдера.
Браузерные сценарии — [`dirty-guard.spec.ts`](../form-develop-app-e2e/src/dirty-guard.spec.ts):
6 проверок Chromium/WebKit для клавиатуры, возврата фокуса, отсутствия submit,
подтверждения ухода и нативного `beforeunload`.

| Тип  | Количество | Статус |
| ---- | ---------- | ------ |
| Unit | 34         | Готово |
| E2E  | 23 файла   | Готово |

## Запуск тестов

```bash
nx test form-develop-app                            # Unit тесты
nx e2e form-develop-app-e2e                          # Все E2E
nx e2e form-develop-app-e2e -- --project=chromium    # Только Chrome
nx e2e form-develop-app-e2e -- --grep="Schedule"     # По названию
```

## E2E тесты (23 файла)

| Файл                                  | Описание                                                                                |
| ------------------------------------- | --------------------------------------------------------------------------------------- |
| `example.spec.ts`                     | Навигация, заголовки страниц                                                            |
| `form-submit.spec.ts`                 | CRUD операции с рецептами                                                               |
| `fields-demo.spec.ts`                 | Поля формы, в том числе копирование расписания, предупреждение и фокус переключателя    |
| `schedule-intervals-demo.spec.ts`     | Интервалы расписания, ночная смена, фокус и копирование видимых будней                  |
| `persistence-demo.spec.ts`            | Локальные черновики, сбой и повтор записи, RU/EN, перезагрузка и исключённое поле       |
| `pin-input-demo.spec.ts`              | PinInput компонент                                                                      |
| `slider-demo.spec.ts`                 | Slider компонент                                                                        |
| `rating-demo.spec.ts`                 | Rating компонент                                                                        |
| `file-upload-demo.spec.ts`            | FileUpload (button, dropzone, input)                                                    |
| `rich-text-demo.spec.ts`              | RichText (Tiptap) редактор                                                              |
| `when-demo.spec.ts`                   | Form.When условный рендеринг                                                            |
| `steps-demo.spec.ts`                  | Form.Steps, живая визитка, возврат из сводки и одно подтверждение                       |
| `calculated-demo.spec.ts`             | Масса и габариты, точность, смена единиц, объём и очистка                               |
| `date-range-demo.spec.ts`             | DateRange с пресетами                                                                   |
| `tags-demo.spec.ts`                   | Tags ввод тегов                                                                         |
| `autocomplete-demo.spec.ts`           | Autocomplete с подсказками                                                              |
| `numeric-demo.spec.ts`                | NumberInput, Currency, Percentage                                                       |
| `masked-demo.spec.ts`                 | Phone, MaskedInput и ввод госномера с проверкой каретки                                 |
| `advanced-demo.spec.ts`               | Address (выбор, ручная правка, отправка), Duration, DateTimePicker                      |
| `undo-redo-demo.spec.ts`              | Защищённое поле, сравнение, восстановление по ключу и проверка зависимости              |
| `provider-autofill-demo.spec.ts`      | Подтверждение банковских и адресных подсказок, конфликты, отмена и ручной режим         |
| `error-navigation-demo.spec.ts`       | Переход из сводки ошибок к строке, составному полю и удалённой цели на ширине 360 px    |
| `auth-demo.spec.ts`                   | PasswordStrength, OTPInput                                                              |
| `offline-demo.spec.ts`                | Оффлайн формы: OfflineIndicator, SyncStatus                                             |
| `controlled-state-demo.spec.ts`       | Controlled state, form.Subscribe, live preview                                          |
| `constraints-demo.spec.ts`            | Автоматические Zod constraints (14 тестов × 3 браузера)                                 |
| `native-attributes-demo.spec.ts`      | Фаза 1 zenstack-form-plugin: нативные `@startsWith`/`@url`/`@phone`/`@date`, `@omit`    |
| `cross-field-validation-demo.spec.ts` | Фаза 2 zenstack-form-plugin: кросс-полевая `@@validate`, ошибка привязана к `path`-полю |
| `filters-state-demo.spec.ts`          | `getActiveUrlSyncFields` — чипы активных фильтров, сброс по крестику                    |

## Unit тесты библиотеки

| Файл                        | Тестов | Описание                              |
| --------------------------- | ------ | ------------------------------------- |
| `form-from-schema.spec.tsx` | 15     | FormFromSchema рендеринг и поведение  |
| `form-with-api.spec.tsx`    | 12     | FormWithApi loading/edit/create modes |
| `with-ui-meta.spec.ts`      | 31     | withUIMeta(), хелперы, вложенность    |

---

**Последнее обновление:** 2026-03-31
