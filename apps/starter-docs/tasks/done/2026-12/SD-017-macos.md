---
id: SD-017
title: Провести установку Node.js и Bun в Терминале macOS
status: done
size: S
area: docs
priority: 1
blocked_by:
  - SD-010
owner: starter-docs-dev-habr
stage: Хабр
source: SD-009
created: 2026-12-14
updated: 2026-12-14
closed: 2026-12-14
---

## Что и зачем

На macOS читателю нужен путь через штатный Терминал, без обязательного Homebrew.

Точка входа — _components/prepare-guide.tsx → #macos и #tools-check.

## Приёмка

- [ ] Прямая ссылка #macos работает с клавиатуры. В тексте нет PowerShell, обязательного brew и принудительного перехода в Bash. Проверку на настоящем Mac отмечает только SD-037.

## План

1. Покажи Spotlight → Терминал, выбор установщика macOS и совместимой ветки на https://nodejs.org/en/download. Объясни выбор чипа через «Об этом Mac».
2. Дай ссылку на https://bun.sh/docs/installation для macOS с указанием совместимой версии. Для отсутствующего bun проверь command -v bun и повторное открытие окна. Не переписывай файлы профиля автоматически.
3. Покажи переход в выбранную папку, путь с пробелами заключай в кавычки. Верни к #tools-check.

## Журнал

- 2026-12-14: Chromium: Enter по macOS открывает #macos. Проверены Spotlight, выбор чипа, command -v bun и пример пути с пробелами. Mac в этом прогоне не использовался.

## Итог

Путь через штатный Терминал с выбором установщика для Apple Silicon или Intel.
