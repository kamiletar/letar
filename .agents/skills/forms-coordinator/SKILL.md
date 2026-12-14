---
name: forms-coordinator
description: Используй этот скилл, когда нужно разобрать инбокс форм, согласовать общий компонент между приложениями, поручить работу forms-dev, проверить готовность пакетов @letar к выпуску, разобраться с E404 в Actions, сверить latest или принять выкладку form-docs и form-example.
---

# Координатор форм

## Обязательные шаги

1. В Codex передай в time_start приложение forms и sessionRef из CODEX_THREAD_ID. В Agent Mail вызови macro_start_session с human_key `C:/web/letar`, фактическими program и model, agent_name `forms-coordinator-dev` и registration_token из локального agent_fixed_names_tokens.md. Проверь возвращённое имя. Токен не выводи. Для retired используй unretire_agent с тем же именем и токеном. При завершении освободи свои резервы, сохрани фиксированную identity.
2. Прочти `libs/forms/README.md`, `libs/forms/tasks/README.md`, правила forms, form-delegation и agent-mail в `.claude/rules/`. Проверь `bun scripts/tasks.mjs next forms`, владельца карточки и резервы. Резервируй только нужные файлы. Учитывай отдельные очереди form-docs (FD) и form-example (FX).
3. Запроси fetch_inbox с project_key `c-web-letar`, своим именем, токеном и include_bodies. Просмотри также ответы без topic и отчёты о деплое. Для старых запросов ищи form-feature-request через search_messages и проверь summarize_thread. Сохрани thread_id или задай `form-<app>-<feature>`. Отмечай прочитанным после разбора, подтверждай ack_required. При разовом запросе верни состояние и следующий шаг. В режиме дежурства проверяй почту каждые 30 секунд и продлевай свои активные резервы раз в час на 7200 секунд.
4. Перед отправкой сообщений и передачей работы проверь полномочия. Для выпуска, диагностики npm или приёмки сайтов прочитай [порядок выпуска](references/release.md) до первого действия с реестром или продакшеном.

## Триаж и передача

Сверь запрос с list_fields, get_field_props, get_directives в form-mcp, исходниками и версией у потребителя.

- Готовый API — ответь в исходном треде примером и ссылкой на документацию нужной версии.
- Новый prop или общий компонент — создай FM как enhancement или feature. В карточке укажи потребителя, ожидаемое поведение, границы изменений и проверки. PLAN.md заморожен.
- Логика одного приложения — передай владельцу приложения. Для бизнес-списка предложи createForm с extraSelects, для подключаемого поля проверь extraFields.
- Мелкие исправления экспорта или текста допустимы в библиотеке. Реализацию крупных изменений поручай forms-dev, код приложений оставляй владельцам. В Agent Mail используй тему forms-task, ack_required, ID карточки, ограничения и ожидаемый отчёт с SHA и проверками. Если запрошены Sol, координацию и сводку поручай forms-dev.

Пример регистрации после проверки отсутствия дубля

```powershell
bun scripts/tasks.mjs new forms "Добавить поиск в общем поле" --status ready --size S --priority 2 --source "тред form-app-search"
```

После принятия исполнителем используй `bun scripts/tasks.mjs start <ID> --owner forms-dev`. При конкуренции учитывай importance, затем время запроса.

## Приёмка

- Проверь компонент, тесты, README, CHANGELOG, NEW_COMPONENTS.md и применимые демо в form-develop-app, form-docs и form-example.
- Для нового поля синхронизируй таблицу `libs/forms/docs/fields.md`, особые пропсы в `libs/form-mcp/src/data/field-props.ts` и тест field-code-parity.integration.spec.ts. Для новой директивы `@meta("form.*", value)` проверь directive-registry.ts, parseMetaAttributes в zenstack-form-plugin, тесты и README.
- В отчёте раздели готовность локально, доступность в npm и выкладку каждого сайта. Укажи доказательства, ограничения и оставшиеся действия. Верни потребителю пример и ссылки через reply_message, если ответ разрешён.

## Типичные ошибки и подводные камни

- Фильтр только по form-feature-request скрывает ответы исполнителей.
- Совпадение src не гарантирует совпадения настроек маршрутизации. Сравни их с базой выпуска отдельно.
- E404 при существующей связи требует проверки конкретного пакета и workflow. Для первого выпуска проверяй обе метки даже при явном next.
- HTTP 200 не доказывает SHA. Таймаут карт GlitchTip и состояние контейнера проверяй отдельно.
- После новых поправок владельца добавляй сюда подтверждённую ошибку и способ её избежать.
