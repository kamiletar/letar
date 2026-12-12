---
id: LT-218
title: Перенести привязку EXDN из codex/domain-auction в main Letar
status: ready
size: M
area: infra
priority: 1
blocked_by: []
owner: ""
stage: ""
source: codex/domain-auction
created: 2026-12-13
updated: 2026-12-13
---

## Что и зачем

Сохранить работу из `codex/domain-auction` при сведении двух main Letar. Это отдельная
задача интеграции монорепозитория. Приёмка превью и локальная разработка EXDN могут идти независимо.
Не удалять ветку и её worktree до проверки результата. Публикация, деплой и удаление в задачу не входят.

## Приёмка

- [ ] В локальной main Letar есть ровно одна запись в .gitmodules для apps/domain-auction,
      gitlink на опубликованный 9ce487e865e4e9ce99be0ae401ab819dfb00c328 или проверенного
      опубликованного потомка и согласованный с его package.json bun.lock. Версия не ниже 0.3.24.
- [ ] В изолированной копии с приватными зависимостями проходят bun install --frozen-lockfile,
      bun scripts/check-lock-workspace-versions.mjs, nx typecheck domain-auction и nx test domain-auction.
      Проверить доступность SHA на origin приложения явно, даже если хук пропустил submodule.
- [ ] В журнале записать итоговый SHA main, вывод git ls-tree main apps/domain-auction,
      сопоставление коммитов ветки с перенесёнными изменениями и остаток до публикации.
      Проверить git merge-base --is-ancestor для итогового коммита и refs/heads/main.
      До публикации в origin/main сохранить удалённую ветку как страховку.

## План

1. Начать в корне Letar с git worktree list --porcelain, git fetch origin main codex/domain-auction,
   git status -sb и git ls-tree для main, origin/main и origin/codex/domain-auction по apps/domain-auction.
   Найти приватный чекаут в worktree codex/domain-auction. Проверить его локальную main и origin/main отдельно.
2. Сравнить git log --oneline origin/main..origin/codex/domain-auction и git diff origin/main...origin/codex/domain-auction --stat.
   Сверить уже перенесённые правки forms (50e44f95f → abc2712f2) и общего стартера (3083bfdfb).
   Не переносить дубли и чужие задачи. Проверить соответствие промежуточных привязок конечной версии.
3. В изолированной копии целевой main перенести только недостающую запись из .gitmodules,
   опубликованный gitlink и зависимости EXDN. Пересобрать lock под целевую main и проверить diff по пакетам.
   Не заменять весь lock версией ветки. При новом SHA в main исключить откат.
4. Когда целевые файлы свободны, перенести проверенный патч в локальную main отдельным коммитом.
   Если правки всё ещё заняты, записать проверенный результат и точное условие возврата.
   Не менять чужой индекс, данные превью или неопубликованные коммиты приложения.

## Журнал

- 13.12.2026. origin/codex/domain-auction = b2d12ff02. Локальная main без gitlink,
  в bun.lock есть посторонние правки. Прямой merge конфликтует в .gitmodules и bun.lock.
  origin/main на 65b97e93a содержит 992e882b (0.3.10). Этот SHA — предок 9ce487e8 в приложении.
  Для origin/main проверка merge-tree показала конфликты gitlink, bun.lock и навыков стартера.
  Последние привязки в ветке — 6e5a098f7, 2bc762905, b2d12ff02. Нужен точечный перенос.

## Итог
