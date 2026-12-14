# Проверка каталога и перехода между шагами

## Обязательно при изменении all-fields

Из корня репозитория запусти
`bun test apps/form-example/src/app/examples/all-fields/catalog.spec.ts`.
Сверь ключи схемы, индекс, группы и начальные значения. Каждый ключ должен входить ровно в одну группу.
В полном и групповом JSON проверь замену на `[hidden]` для password, securePassword, passport, pin,
otp, files, phone и address. Неизвестный ключ должен исчезнуть, видимый name — остаться в своей группе.
Используй синтетические значения.

## Рекомендуемый порядок диагностики

Сначала открой полный вывод Nx по пути после `full log:`. При `strict mode violation` выпиши
тест, браузер, локатор и доступные имена всех совпадений. В FX-012 в Chromium и Firefox упал
`apps/form-example-e2e/src/multi-step.spec.ts:15`. Шаблон `/next|далее/i` выбрал Next и
Open Next.js Dev Tools. Это объяснило два сбоя навигации из 96 тестов в dev.
Для FX-013 проверяй выбор по полному имени кнопки на обоих языках. Это предложение до повторного
прогона. Выбор первого совпадения скроет неоднозначность.

Для воспроизведения dev используй отдельное окно PowerShell. В FX-012 порт 3022 был свободен.
Если он занят, сначала выбери свободный порт и согласованно поменяй обе переменные.

```powershell
$env:BASE_URL='http://localhost:3022'
$env:PORT='3022'
$env:NX_DAEMON='false'
$env:NX_TUI='false'
nx e2e form-example-e2e --skip-nx-cache -- --workers=2
```

## Обязательно для локальной production-приёмки

Заверши собственный dev-прогон. В отдельном окне из корня выполни `nx build form-example`.
После успешной сборки на свободном порту запусти
`node node_modules/next/dist/bin/next start apps/form-example --hostname 127.0.0.1 --port 33027`.
Убедись, что именно этот процесс готов. Во втором окне PowerShell из корня выполни команды ниже.
Для каждого прогона используй новый каталог отчётов.

```powershell
$env:BASE_URL='http://127.0.0.1:33027'
if ((Invoke-WebRequest $env:BASE_URL).StatusCode -ne 200) { throw 'Сборка недоступна' }
$art = New-Item -ItemType Directory -ErrorAction Stop -Path ".claude/artifacts/form-example-$(Get-Date -Format yyyyMMdd-HHmmss)"
$env:PLAYWRIGHT_JSON_OUTPUT_NAME="$art/results.json"
node node_modules/@playwright/test/cli.js test -c apps/form-example-e2e/playwright.config.ts --workers=2 --reporter=list,json --output="$art/results" *> "$art/production.log"
```

Проверь код завершения, `production.log`, массив `errors` и `stats` в `results.json`.
Вложенные `suites → specs → tests` сгруппируй по `projectName` и `status`.
Отдельно сообщи пропуски, нестабильные и неожиданные результаты. Останови свой сервер через Ctrl+C.
В FX-012 прошли 32 теста в каждом из Chromium, Firefox и WebKit, всего 96 без пропусков и повторных
успехов после сбоя. Для новой версии сравнивай с её набором тестов.
