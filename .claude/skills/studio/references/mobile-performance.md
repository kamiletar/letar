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

Зафиксируй версию, .next-prodcheck/BUILD_ID, конечный URL, статус, Content-Encoding и Cache-Control.
При 307 с Location на тот же путь проверь имя слушателя. В ST-010 с привязкой к 127.0.0.1
rewrite вёл на абсолютный URL, с localhost вернулись 200 и относительный /ru/support.
Останови только свой сервер по завершении проверки.

## Выбор измерения

Для сравнения изменений на /podderzhka по умолчанию используй полный Lighthouse
с `throttlingMethod: 'devtools'` и трассой. Для воспроизведения ST-010 на / и /privacy
выбери `simulate`. Сравнивай только одинаковые профили. Параметры обоих запусков и
исходные результаты записаны в apps/studio/docs/mobile-performance.md.
Скрипты .claude/artifacts/st010.mjs и st058.mjs локальные, пути к кешу зависят от машины.
В ST-058 использовали Chromium 159, Lighthouse 13.5.0, mobile 412 × 823, DPR 1,75,
CPU ×4, задержку запросов 562,5 мс, 1474,56/675 Кбит/с, ru-RU и ещё 5 с после загрузки.
Внешние HTTPS-запросы блокировались. Не включай глобальное сжатие ради результата, это затрагивает SSE.

Для каждой версии выполни три цикла. Каждый цикл начинай в новом браузере.

1. Первый визит — чистый профиль, загрузчик проходит четыре эпохи.
2. Повтор — та же вкладка, `disableStorageReset: true`. Проверь по network-requests,
   что чанки загружены из кеша.
3. Холодный с seen — новая вкладка со сбросом кеша. До скриптов страницы установи
   `sessionStorage.setItem('studio.modern.seen', '1')` через evaluateOnNewDocument.
   Проверь data-era-skip и фактическую загрузку JS по сети.

Сохрани JSON каждого прогона и трассу первого запуска каждого режима в .claude/artifacts/.
Проверь, что `lhr.audits['largest-contentful-paint'].numericValue` — конечное число
в миллисекундах. Сокращённая сборка DevTools вернула Shim Audit при доступном
Performance. Исключи такой отчёт и повтори запуск с полной версией Lighthouse.

## Как читать результаты

Покажи значения и медианы LCP, CLS и Performance отдельно по режимам. Для страницы с
эпохами добавь Speed Index и TBT. LCP может учитывать абзац под оверлеем до его исчезновения.
Полевой INP требует своего источника и периода.

В ST-058 для ранних скриптов суммировали transferSize при resourceType Script и
rendererStartTime < 2000 мс. Сравни также конец загрузки этих файлов и полный total-byte-weight.
После перехода на @letar/forms/i18n чанк полей ушёл из ранних запросов, но загружался позже.
Проверяй время запроса и содержимое чанка, его номер меняется между сборками.

Для проверки SSR, режима без JS, тем и переходов после замеров выполни

```powershell
$env:BASE_URL='http://localhost:3125'
nx run studio-e2e:e2e-public --excludeTaskDependencies -- --workers=1
```

При ошибке чтения графа Nx в этой сессии помог повтор с NX_DAEMON=false и
NX_ISOLATE_PLUGINS=false. Отдельно укажи сбои и повторы. Публичный набор не проверяет кабинеты.
