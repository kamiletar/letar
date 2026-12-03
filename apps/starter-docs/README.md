# Letar Starter

Русскоязычный сайт о запуске проектов, работе с агентами и обновлениях Nx.
Библиотека игр служит учебным примером проекта с PostgreSQL и формами.

## Запуск сайта

Из корня монорепозитория:

```powershell
nx dev starter-docs
```

Сайт откроется на [localhost:3130](http://localhost:3130). Для самого сайта достаточно
зависимостей монорепозитория. Команды для чистого приложения и учебного примера находятся
на странице «Быстрый старт».

## Обновление документации

Страницы находятся в `src/app/docs/[slug]/page.tsx`, названия разделов и общие команды
в `src/app/_content.ts`. При выпуске новой версии сверьте их с
[README CLI](../../libs/create-letar/README.md) и
[манифестом совместимости](../../libs/nx-starter/src/compatibility/compatibility.json).
Публичную команду установки добавляйте после проверки обоих пакетов в npm.

```powershell
nx run-many -t lint,typecheck:tsgo,test,build --projects=starter-docs
```
