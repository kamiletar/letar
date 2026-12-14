# Проверка поля перед предложением

## Найти аналог

Начни с `libs/forms/docs/field-inventory.md` и даты среза. Сверь с текущими
`libs/forms/src/lib/declarative/index.ts`, `libs/forms/src/entries/`, `libs/forms/docs/fields.md`.
Ищи по назначению и имени в apps и libs, включая extraFields, lazySelects, extraSelects,
отдельные Input, Editor и обёртки. Проверь место применения в форме и тесты. Например,
для графика ищи WorkingHours и Schedule, для госномера — PlateNumber и «госномер».
Перед созданием карточки сравни открытые задачи и архив в `libs/forms/tasks`.

По умолчанию предложи композицию существующих полей. Для переноса из приложения укажи
ограничения среды и совместимость данных. Приватные пути оставляй в `.claude/artifacts/`.
В публичные карточки включай обезличенный сценарий, критерии и границы проверки.

## Посчитать проекты

Из корня Letar выполни команды ниже. Сначала проверь наличие всех подмодулей. Минус означает отсутствие рабочего дерева. Для приложений с одним корневым project.json скрипт
пробует прочитать закреплённую ревизию из локальной базы Git. В archived попадают проверенные пути
и SHA, в missing — пропуски с ненулевым кодом выхода. При пропусках укажи неполное покрытие.
Не публикуй исходный JSON с приватными путями. Плюс означает расхождение с закреплённой ревизией.

```powershell
git config -f .gitmodules --get-regexp path
git submodule status
nx graph --file=.claude/artifacts/fm-graph.json
node .agents/skills/forms-dev/scripts/count-fields.cjs
```

Скрипт использует rg и TypeScript из workspace. В JSON projects — число уникальных корней
с прямыми вызовами, used — число использованных полей, counts — число корней на каждое поле.
Он учитывает прямой JSX вида `<AppForm.Field.String>` и `<Form.Document.INN>` по ближайшему
корню Nx внутри apps. Исключает apps/form-*, E2E, тесты, stories и generated. Косвенные вызовы,
рендер по схеме, шаблоны Vue и Angular и локальные расширения проверяй отдельно. При изменении
реестра и подключаемых редакторов сверь ключи counts с источниками. При нуле сообщай границы поиска.

## Сравнить адаптеры

Проверь src/index.ts и подпути package.json в libs/forms-shadcn, forms-vue, forms-vue-shadcn
и forms-angular. Учитывай FieldInput в Vue, FieldSegmentGroup в React shadcn, суффикс Component
и регистр сокращений в Angular. Для каждого поля покажи экспорт, ссылку на демо, тест и фактический
результат запуска либо отметку «не запускался». В общих демо проследи импорт до libs/forms/demo.
Различай исходники main и опубликованную версию. Для браузерных сценариев начни с
`apps/form-develop-app-e2e/FIELDS.md`, дополнительно проверь form-docs-e2e и form-example-e2e.
