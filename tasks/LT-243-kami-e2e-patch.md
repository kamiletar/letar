---
id: LT-243
title: Проверить границы отправки Kami E2E для LT-088
status: ready
size: S
area: repo-audit
priority: 2
blocked_by: []
owner: ""
stage: ""
source: Аудит Letar 2026-12-13
created: 2026-12-13
updated: 2026-12-13
---

## Что и зачем

Вторая часть LT-088 — проверить единственный одобренный патч Kami E2E 1898e5b перед отправкой.

## Приёмка

- [ ] Прямая отправка допустима только при предке origin/main, одном ожидаемом коммите и двух ожидаемых файлах. Любой дополнительный коммит исключает её. Саму отправку и смену gitlink здесь не выполнять.

## План

1. Выполни `git -C apps/kami-e2e status -sb`, `git -C apps/kami-e2e log --oneline origin/main..1898e5b` и `git -C apps/kami-e2e merge-base --is-ancestor origin/main 1898e5b`. Используй локальную ссылку и запиши её SHA.
2. Сверь `git -C apps/kami-e2e diff --stat origin/main 1898e5b` и фактическую правку пробела в src/10-site-to-studio.spec.ts, версию package.json и `git ls-tree HEAD apps/kami-e2e`.
3. В итоге для LT-088 укажи одну из ситуаций — уже включён, можно отправить точный SHA после обновления refs, нужен изолированный перенос.

## Журнал

## Итог
