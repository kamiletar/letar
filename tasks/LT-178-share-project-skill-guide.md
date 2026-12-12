---
id: LT-178
title: Свести инструкции перехода на общий проектный навык к одному источнику
status: idea
size: S
area: starter
priority: 3
blocked_by: []
owner: ""
stage: ""
source: LT-177
created: 2026-12-12
updated: 2026-12-12
---

## Что и зачем

Инструкции `--check` и `--link` повторяются в трёх документах стартера. При смене
контракта команды могут разойтись.

## Задание для отдельной сессии

В начале запусти `time_start` для внутренней работы Letar с `sessionRef` текущего чата.
Сравни блоки «С 0.5.2 редактируйте» в `libs/nx-starter/README.md`,
`libs/nx-starter/src/generators/preset/files/root/docs/working-with-agents.md.template`
и `libs/nx-starter/src/generators/skills/files-workspace/project-skill/SKILL.md`.
Выбери общий источник и обеспечь доступ к инструкции в npm-архиве, новом workspace
и при отдельной установке навыка в существующий проект. Сохрани ручные правки команды.
Проверь результат через `nx test letar-nx` и `nx run letar-nx:test:package`.
