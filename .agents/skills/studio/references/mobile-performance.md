# Мобильные замеры Studio

## Обязательные условия локального прогона

Работай из корня Letar. До сборки проверь, что DATABASE_URL указывает на выделенную
локальную тестовую БД. Для ST-010 и ST-058 использовали 127.0.0.1:5446/studio_pause_187.
Не выводи строку подключения. Сверь назначения таргетов в apps/studio/project.json.
Исключение транзитивных задач защищает от посторонних db-таргетов
(см. .claude/docs/nx-build-transitive-dev-db-reset.md). Не занимай чужой порт.

В терминале сервера с уже заданным тестовым DATABASE_URL выполни в PowerShell

```powershell
$env:JOBS_ENABLED='false'
$env:ALLOW_DEV_SESSION='false'
$env:STUDIO_PAUSE_TEST='0'
$env:STUDIO_PAUSE_PREVIEW='0'
$env:GLITCHTIP_DSN=''
$env:NEXT_PUBLIC_GLITCHTIP_DSN=''
$env:NEXT_PUBLIC_UMAMI_SCRIPT_URL=''
$env:NEXT_PUBLIC_UMAMI_WEBSITE_ID=''
$env:BETTER_AUTH_URL='http://localhost:3125'
$env:NEXT_TELEMETRY_DISABLED='1'
$env:NX_DAEMON='false'
nx run studio:build:prodcheck --excludeTaskDependencies --skip-nx-cache --output-style=static
```

После успешной сборки запусти сервер в том же окружении

```powershell
nx run studio:start:prodcheck --excludeTaskDependencies --output-style=static -- --hostname=localhost
```

Во втором терминале проверь ответ без перехода по редиректу

```powershell
curl.exe -sS -H 'Accept-Language: ru-RU' -D - -o NUL http://localhost:3125/podderzhka
```

При [проверке ответа](/.claude/docs/browser-verification.md#lighthouse) запиши `.next-prodcheck/BUILD_ID`.
В ST-010 на 127.0.0.1 rewrite вёл на абсолютный URL, с localhost вернулись 200 и относительный /ru/support.

## Выбор измерения

Для сравнения изменений на /podderzhka по умолчанию используй полный Lighthouse
с `throttlingMethod: 'devtools'` и трассой. Для воспроизведения ST-010 на / и /privacy
выбери `simulate`. Сравнивай только одинаковые профили. Параметры обоих запусков и
исходные результаты записаны в apps/studio/docs/mobile-performance.md.
Скрипты .claude/artifacts/st010.mjs и st058.mjs локальные, пути к кешу зависят от машины.
В ST-058 использовали Chromium 159, Lighthouse 13.5.0, mobile 412 × 823, DPR 1,75,
CPU ×4, задержку запросов 562,5 мс, 1474,56/675 Кбит/с, ru-RU и ещё 5 с после загрузки.
Внешние HTTPS-запросы блокировались. Не включай глобальное сжатие ради результата, это затрагивает SSE.

Пройди [три режима Lighthouse](/.claude/docs/browser-verification.md#lighthouse).
Для первого входа проверь четыре эпохи загрузчика. Для холодного входа с seen установи
`sessionStorage.setItem('studio.modern.seen', '1')` через evaluateOnNewDocument.
Сверь data-era-skip. После перехода на @letar/forms/i18n чанк полей загружался позднее.

Для проверки SSR, режима без JS, тем и переходов после замеров выполни

```powershell
$env:BASE_URL='http://localhost:3125'
nx run studio-e2e:e2e-public --excludeTaskDependencies -- --workers=1
```

При сбое графа используй [диагностику Nx](/.claude/docs/project-session.md#диагностика-nx-на-windows). Публичный набор не проверяет кабинеты.
