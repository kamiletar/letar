---
id: FM-045
title: Проверять компиляцию generate_form против опубликованного API
status: done
size: M
area: form-mcp
priority: 2
blocked_by: []
owner: forms-dev
stage: ""
source: FM-042, проверка статьи 11
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

Вызов @letar/form-mcp 2.7.0 generate_form({fields:[{name:"email",type:"String",label:"Email"}]}) даёт TS2353 на schema в useAppForm и TS2552 на Form с @letar/forms 3.1.1. Статья 11 показывает отдельно проверенный компонент.

## Приёмка

- [x] Собирать вывод генератора в strict TSX на чистой установке. Проверить импорты и отправку значений через актуальный API.

## План

Проверить реальный ответ MCP в чистом npm-проекте, скомпилировать TSX и отправить данные через Chromium. Сверить сопутствующие ответы статьи 11.

## Журнал

- 14 декабря передано координатору форм через Agent Mail, сообщение 3112.
- 2026-12-14: Nx format, lint, typecheck:tsgo, build:npm и FORM_MCP_NPM_SMOKE=1 nx test @letar/form-mcp прошли. 85 тестов с npm forms 3.1.1, затем интеграционный тест с локальными forms и forms-core. Strict TypeScript проверил 4 ответа generate_form, FileUpload in-form и 2 шаблона CRUD. Chromium проверил точное значение email в MyForm, ошибку и успех ContactForm, DraftForm без схемы.

## Итог

Декларативный Form, onSubmit получает значения. Ограничены типы полей и цепочки валидации. Добавлен воспроизводимый npm-тест. Публикации не было.
