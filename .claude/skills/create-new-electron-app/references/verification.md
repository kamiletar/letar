## Шаг 5 — Как проверять то, что нельзя проверить в песочнице

**GUI-уровень (клики, диалоги, drag&drop) в песочнице Claude Code не проверяется** — Chromium
network service падает даже с `--no-sandbox`. Не считай «собралось и алгоритм проверен» равным
«протестировано»: настоящие GUI-баги вылезают на первом живом запуске.

**Main-процесс проверяется headless, окно создавать не нужно:**

```bash
bun build main/services/<сервис>.ts --target=node --format=cjs \
  --external electron --outfile scripts/.bundle.cjs
npx electron scripts/verify-<что-проверяем>.cjs <аргументы>
```

Скрипт доходит до `app.whenReady()` и гоняет любые сервисы main-процесса — Chromium при этом не
поднимается, падать нечему. Так проверен весь пайплайн `poster-microtext-desktop` на реальной
картинке, без единого клика.

**Для GUI — e2e через Playwright + `electron.launch()`** (образец: `apps/animatrona-e2e`,
`helpers/electron.helpers.ts` — изолированный `--user-data-dir`, стабы `dialog.showOpenDialog`,
ожидание main-окна после splash). Заводится генератором:

```bash
nx g @letar/generators:e2e-suite <name>
```

⚠️ **E2E-тест, который «проходит», может ничего не проверять.** Прецедент в `animatrona-e2e`: все
тесты плеера искали `getByRole('link', { name: /плеер/i })`, а пункты сайдбара — `Box as="button"`.
Локатор не находился, тесты уходили в `test.skip()` и репорт был зелёным. Правила, чтобы не
повторить:

- скипать только по одной причине — отсутствие production-билда; всё остальное — провал теста;
- не использовать `isVisible()` для ожидания (возвращает результат немедленно) — только
  `expect(...).toBeVisible()` / `waitFor`;
- новый тест сначала прогнать на **старом** билде и убедиться, что он **падает** — иначе он не
  доказывает ничего.
