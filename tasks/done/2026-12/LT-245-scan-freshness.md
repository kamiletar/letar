---
id: LT-245
title: Проверить полноту свежего локального скана зависимостей
status: done
size: S
area: repo-audit
priority: 2
blocked_by: []
owner: PurpleTower
stage: ""
source: Аудит Letar 2026-12-13
created: 2026-12-13
updated: 2026-12-13
closed: 2026-12-13
---

## Что и зачем

Снимок от 3 сентября устарел. Нужна проверяемая оценка для LT-086 без обновления зависимостей и отправки в dashboard.

## Приёмка

- [x] Сбой реестра или разбора не принят за ноль. При неполном скане указаны пробелы, для недоступных данных оставлено ожидание. Нет POST в dashboard, изменений зависимостей и рабочего bun.lock.

## План

1. В `scripts/deps-scan.ts` проверь обработку ошибок bun outdated и bun audit. Даже dry-run пишет `.claude/state/deps-last-scan.json`, поэтому используй отдельную локальную копию Git без remotes и секретов.
2. В копии той же ревизии проверь доступность зависимостей сканера и состав workspace. Выполни `bun scripts/deps-scan.ts --dry-run --out .claude/state/audit-local.json`. Сверь исходы обеих команд со сводкой и отметь отсутствующие подмодули.
3. В журнал внеси дату, SHA, охват, riskScore, outdatedCount и vulnCount только при подтверждённых данных. Не коммить payload и не заменяй исходное состояние.

## Журнал

- 2026-12-13: 13.12.2026, b6bcc30e1334e0ca30557822003435dfe23f8ced. Изолированная локальная Git-копия без remotes и env, корневой манифест, lock, 131 манифест workspace, сканер и локальный chalk. Исключены все 22 gitlink из .gitmodules этой ревизии (20 apps, libs/driving-school-db и .claude/private). Для LT-086 проверить их отдельно перед обобщением. Сканер запускает корневой outdated без --recursive, 96 строк сводки не означают число всех зависимостей.
- bun scripts/deps-scan.ts --dry-run --out .claude/state/audit-local.json завершился с кодом 0. Повторный bun outdated код 0 и 94 строки (35 major, 28 minor, 31 patch), единственная особенность имени canvas (optional), строки 205–208 снимают только dev и peer.
- bun audit --json код 1 с валидным JSON, css-what и glob совпали с обеими отметками moderate. В этом снимке riskScore 39/100, outdatedCount 94, vulnCount 2. scripts/deps-scan.ts:178–185,214–224 проверяет пустой вывод outdated, но :241–254 превращает пустой stdout audit в пустой объект даже при ошибке, невалидный JSON вызывает ошибку. Не принимать ноль без исходного ответа.
- Сверены хеши рабочего bun.lock и deps-last-scan.json до и после, оба неизменны. Dashboard пропущен, файлы скана только в локальных артефактах.

## Итог

Подтвердить локальную сводку зависимостей и границы покрытия
