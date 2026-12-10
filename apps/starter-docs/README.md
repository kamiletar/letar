# Letar Starter

Русскоязычный сайт о запуске проектов, работе с агентами и обновлениях Nx.
Библиотека игр служит учебным примером проекта с PostgreSQL и формами.

## Запуск сайта

Из корня монорепозитория:

```powershell
nx dev starter-docs
```

Сайт откроется на [localhost:3130](http://localhost:3130). Для самого сайта достаточно
зависимостей монорепозитория. «Быстрый старт» показывает запуск чистого приложения и первое
задание для агента. В руководстве по VPS описаны закрытое превью, выпуск подтверждённого
коммита и настройка HTTPS. Руководство по передаче клиенту охватывает экспорт кода,
восстановление PostgreSQL и медиа, проверку интеграций и переключение домена.
У библиотеки игр свой раздел документации.

## Production

Сайт работает в standalone-контейнере на порту 3130. На сервере создайте
`.env.docker` из `.env.docker.example` для штатного деплоя. База данных и секреты сайту не нужны.

## Обновление документации

Страницы находятся в `src/app/docs/[slug]/page.tsx`. Версии каналов npm и команды установки
находятся в `src/app/_content.ts`. Сайт использует `src/app/_quickstart.ts` для HTML, копируемого
промпта и Markdown. При выпуске новой версии сверьте их с
[README CLI](../../libs/create-letar/README.md) и
[манифестом совместимости](../../libs/nx-starter/src/compatibility/compatibility.json).

Для чистого проекта нужны Node.js 24 от 24.22.1 и Bun 1.4.4 или 1.4.5. В родительской папке
выполните `npx --yes create-letar@0.4.2 my-app` для выпуска `next` с навыками Codex и Claude Code.
Для стабильного канала `latest` используйте `npx --yes create-letar@0.3.1 my-app` в отдельной
родительской папке. Из созданной папки запустите `bun run dev` и откройте
[localhost:3000](http://localhost:3000). На главной «Начать с Codex» копирует задание
до первой правки и проверенного превью.

Перед выпуском документации проверьте оба пакета в публичном npm.

```sh
npm view create-letar dist-tags --json --registry=https://registry.npmjs.org
npm view @letar/nx dist-tags --json --registry=https://registry.npmjs.org
```

Сверьте `latest` и `next` обоих пакетов с `starterReleases`. Для каждого изменившегося канала
выполните точную команду сайта в пустой папке вне Letar. Сверьте версию плагина в
`.letar/starter.json`, выполните `bun run check`, запустите приложение и проверьте HTTP 200.
Проверьте команды в HTML и `/docs/quickstart.md` production-сборки, затем повторите
проверку публичного HTTPS после выкладки.

```powershell
nx run-many -t lint,typecheck:tsgo,test,build --projects=starter-docs
```
