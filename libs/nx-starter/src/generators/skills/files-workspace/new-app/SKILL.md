---
name: new-app
description: Создай новое приложение в монорепозитории Letar Starter и проверь его запуск.
---

# Новое приложение

Выбери уникальные имя и порт. Возьми npm scope из соседних пакетов или соглашения команды.
Из корня workspace запусти генератор, подставив имя, scope без `@` и свободный порт.

```sh
bun run nx g @letar/nx:new-app catalog --scope=my-team --port=3100 --no-interactive
bun install
bun run nx show project catalog --json
bun run nx run-many -t lint,typecheck,test --projects=catalog
bun run nx run catalog:dev
```

Навык проекта генерируется в `apps/catalog/.agents/skills/` со ссылкой для Claude Code.
Общие для нескольких приложений контракты и компоненты размещай в библиотеке workspace.
Если приложению нужны БД, авторизация и формы, примени навыки `zenstack`, `better-auth` и `forms`.
Переноси пример из профиля `games` по частям, оставляя доменные модели в своём приложении.
