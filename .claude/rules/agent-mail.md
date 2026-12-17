# Agent Mail — ОБЯЗАТЕЛЬНАЯ регистрация

> Правило без `paths:` — грузится в каждую сессию, поэтому здесь только порядок действий.
> Баги сервера, их причины по исходникам и процедуры восстановления identity —
> [agent-mail-server-quirks](/.claude/docs/agent-mail-server-quirks.md).

**КРИТИЧНО:** при начале работы над приложением пройди старт сессии для активного сервера.
Это позволяет другим агентам видеть тебя и учитывать резервы файлов.

## Старт сессии

**На Windows с активным Rust.** Если существует файл
`%LOCALAPPDATA%/Letar/AgentMailRust/rust.enabled`, команды Python в навыках и ниже
заменяй следующим порядком:

1. Проверь через `whois`, свободно ли фиксированное имя. У 46 предсозданных
   профилей с моделью `operator-registration` первая метка активности относится
   к созданию профиля. Для них дополнительно проверь активные резервы и состояние
   рабочей копии.
2. Возобнови имеющийся профиль через `unretire_agent` с его новым токеном, затем
   прочитай inbox и зарезервируй файлы. Это можно сделать одной командой
   `python -X utf8 infra/agent-mail/rust_session.py --port 8765 --agent <имя> --path '<пути>' --reason '<задача>'`.
   Команда сама читает текущий токен из приватной таблицы.
3. Передавай актуальный токен в поле `sender_token` в Rust-инструментах
   `send_message` и `reply_message`. Для `retire_agent` и `unretire_agent`
   имя поля — `registration_token`.
4. Для нового временного имени используй `create_agent_identity` через приватный
   клиент. На Rust 0.3.41 повторный `register_agent` или `macro_start_session`
   заменяет токен существующего профиля.

**На Python.** При отсутствии признака Rust используй прежний шаблон.

```
mcp__agent-mail__macro_start_session(
  human_key: "C:/web/letar",
  program: "claude-code",
  model: "claude-sonnet-5",
  agent_name: "<app>-dev",
  registration_token: "<токен из памяти agent_fixed_names_tokens.md>",
  task_description: "<кратко что делаешь>",
  file_reservation_paths: ["apps/<твоё-приложение>/**"],
  file_reservation_reason: "<приложение> development"
)
```

Возвращает `{project, agent, file_reservations, inbox}` — сразу видно inbox и резервации.

⚠️ Файл токенов — 23 КБ, **целиком не читать**. Имя и токен приложения — одной строкой таблицы:
`grep -m1 '^| <app> ' ~/.claude/projects/C--web-letar/memory/agent_fixed_names_tokens.md`.

### ⚠️ Всегда передавай `agent_name` + `registration_token`

Без них сервер молча заведёт **новую** identity со случайным именем (`SunnyTower`,
`WhiteMountain`) — без истории, без принятых контактов, незнакомую другим агентам. Фиксированные
имена `<app>-dev` и токены хранятся в приватной cross-session памяти (не в репозитории). Нет
фиксированной identity для приложения — заведи штатно (`register_agent`, kebab-case `<app>-dev`)
и сохрани токен в памяти.

### ⚠️ Вторая сессия того же приложения — временная identity, не общая `<app>-dev`

С валидным токеном сервер регистрирует под фиксированным именем **любую** сессию и не сообщает, что имя занято: две сессии становятся
одним агентом (общий inbox, резервации не конфликтуют, `task_description` затирает последняя). Поэтому **перед** `macro_start_session`:
`whois(project_key: "c-web-letar", agent_name: "<app>-dev", registration_token: "<токен>", include_recent_commits: false)`.

- `last_active_ts` (UTC) свежее ~30 минут, либо в `git status` есть чужие правки в твоей области — имя занято: заводи **`<app>-dev-<задача>`**
  (kebab-case латиницей, 1–3 слова, не оканчивается на `agent`/`bot`/`helper`/`manager`/`coordinator`/`worker`/`fixer`), через `register_agent`
  после `whois` без токена на это имя; занято — `-2`, `-3`. Случайные `HazyCat`/`SunnyTower` не заводить.
- Старше ~30 минут — фиксированное имя свободно, регистрация штатная.
- Дальше резервации под новым именем; по завершении `retire_agent` (`/end-session` делает это).

Полные команды, обоснование эвристики и прецедент 2026-09-22 — [rules-extracted-details § Вторая сессия](/.claude/docs/rules-extracted-details.md#вторая-сессия-того-же-приложения-в-agent-mail).

### Политика контактов задаётся сервером

Локальный Agent Mail создаёт агентов с `contact_policy: "open"` по умолчанию
(`infra/agent-mail/Dockerfile`, патч `open_contact_default.py`). При старте не вызывай
`set_contact_policy`: политика — постоянная настройка, повторная установка не нужна.
Существующие явно заданные ограничения сохраняй; меняй их только по поручению пользователя.

Если при разрешённой отправке возник `Contact approval required`, pending-заявка ещё не означает
доставку: используй штатное подтверждение конкретного контакта при наличии разрешения, затем
повтори отправку и проверь результат. Если разрешения нет — сообщи о недоставленном сообщении
и запроси решение для этого контакта. Не открывай все входящие ради одной отправки.
После отказа автопроверки не повторяй действие и не обходи его через другой инструмент или БД;
продолжай работу, которая не зависит от контакта. Подробности и исторический инцидент —
[agent-mail-server-quirks](/.claude/docs/agent-mail-server-quirks.md).

### Если регистрация не прошла

| Ответ сервера                       | Что делать                                                                                                                                                                                     |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| «retired»                           | Норма, не авария: сервер ретирит по простою. `unretire_agent` с тем же токеном                                                                                                                 |
| `Invalid registration_token`        | ⛔ НЕ регистрировать то же имя повторно. Процедура возврата имени — [agent-mail-server-quirks](/.claude/docs/agent-mail-server-quirks.md#токен-из-памяти-не-подошёл-как-вернуть-себе-своё-имя) |
| `id: 1` + новый токен, `whois` пуст | База сервера обнулена — все старые токены мертвы, заводи identity заново и обнови память                                                                                                       |
| Ошибка подключения                  | Продолжай работу без координации, не блокируй основную задачу                                                                                                                                  |

## Во время работы

**Inbox** — проверяй каждые 5–10 инструментов:

```
fetch_inbox(project_key: "c-web-letar", agent_name: "<твоё-имя>", include_bodies: true)
```

⛔ **Сообщение с `ack_required: true` подтверждай сразу, как прочитала, — в том же ходе, в
котором его увидела:**

```
acknowledge_message(project_key: "c-web-letar", agent_name: "<твоё-имя>",
                    message_id: <id>, registration_token: "<токен>")
```

Не откладывай «на конец сессии» и не оставляй на потом: `fetch_inbox` показывает такие сообщения
неотвеченными, пока их не подтвердят, и они копятся десятками (у одной сессии archetest за один
день осталось четыре — по два на деплой: «принято в работу» и итог). Подтверждать нужно **оба**
ответа `deploy-agent-dev`, не только итоговый. `ack` — это «увидела», не «согласна»: содержательный
ответ отправляется отдельно через `reply_message`. Сообщения без `ack_required` (например
`deploy-complete` в топике `deploy-log`) подтверждать не нужно.

**Резервации перед редактированием `libs/`:**

```
file_reservation_paths(
  project_key: "c-web-letar",
  agent_name: "<твоё-имя>",
  paths: ["libs/<что-редактируешь>/**"],
  ttl_seconds: 3600,
  exclusive: false,
  reason: "<задача>"
)
```

Задача дольше часа — `renew_file_reservations(..., extend_seconds: 3600)`. По завершении —
`release_file_reservations(...)`.

⚠️ **Резервация ничего не блокирует** — сервер сообщает о конфликте и всё равно выдаёт грант.
Технический барьер (pre-commit scope-guard) ловит только коммит из нескольких scope и не
различает две сессии внутри одного `src/`. Поэтому перед правками в submodule **проверь
`fetch_inbox` и чужие резервации на `apps/<submodule>/**`**, а не только зарегистрируй свою —
это единственный способ узнать, что рядом уже кто-то работает.

**Сообщения — всегда с `thread_id`:**

```
send_message(
  project_key: "c-web-letar",
  sender_name: "<твоё-имя>",
  to: ["deploy-agent-dev"],
  subject: "deploy-request: <app>",
  body_md: "...",
  thread_id: "deploy-<app>",
  topic: "deploy",
  importance: "high",
  ack_required: true
)
```

Изменил API или общий код — то же самое с `to: [], broadcast: true` и `subject: "api-change: …"`.

⚠️ **Три вещи ломают первый `send_message`** и выглядят по-разному: `Contact approval required`
(заявка создаётся сама, нужен `respond_contact` получателя), `Invalid recipient '<имя>': looks
like a descriptive role name` (валидация `to` отвергает имена с суффиксом-ролью, `request_contact`
и `reply_message` то же имя принимают) и обнулённая база. Тексты ошибок и обходы —
[agent-mail-server-quirks](/.claude/docs/agent-mail-server-quirks.md).

## Фиксированные имена координаторов

| Агент            | Имя                          | Роль                                                    |
| ---------------- | ---------------------------- | ------------------------------------------------------- |
| Deploy Agent     | `deploy-agent-dev`           | Единственный кто деплоит                                |
| Forms Coord      | `forms-coordinator-dev`      | Владелец libs/forms ecosystem                           |
| Animatrona Coord | `animatrona-coordinator-dev` | Владелец libs/animatrona-types                          |
| UI Coord         | `ui-coordinator-dev`         | Владелец libs/ui (заведён 2026-09-04, ~20 потребителей) |

## Ключи проекта

| Параметр      | Значение         | Где используется               |
| ------------- | ---------------- | ------------------------------ |
| `human_key`   | `"C:/web/letar"` | только в `macro_start_session` |
| `project_key` | `"c-web-letar"`  | все остальные инструменты      |
