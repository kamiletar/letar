---
id: FP-013
title: Внедрить «Лапки» — Player для компьютера
status: done
size: S
area: ui
priority: 2
blocked_by: []
owner: animatrona-folder-player-dev
stage: ""
source: Ками, FPA-046
created: 2026-12-29
updated: 2026-12-29
closed: 2026-12-29
---

## Что и зачем

Связать приложение с семейством Animatrona. Использовать выбранные [мастера](/docs/animatrona/brand/paws/player.svg) из FPA-046.

## Приёмка

- [x] Подключить папку с Нэко к окну, оболочке и сборке Player.

## План

Сверить точки подключения, заменить ресурсы, проверить соответствие платформенному комплекту и выполнить проверки проекта.

## Журнал

- 2026-12-29: 94 теста, сборка Next.js и webpack, тестовая упаковка Windows. Все 10 кадров ICO найдены в EXE. ESLint исходников прошёл после исключения собранных app, renderer/out и scripts/.bundle.

## Итог

Windows и Linux используют комплект Player. В EXE включено редактирование ресурсов без подписи, обновлены окно и стартовый экран.
