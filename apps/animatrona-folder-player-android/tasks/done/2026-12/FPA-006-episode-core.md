---
id: FPA-006
title: Выделить общий разбор эпизодов и типов файлов для Windows и Android
status: done
size: M
area: core
priority: 2
blocked_by:
  - FPA-002
owner: animatrona-folder-player-dev
stage: ""
source: План первого выпуска в RuStore, FPA-001
created: 2026-12-28
updated: 2026-12-28
closed: 2026-12-28
---

## Что и зачем

В [folder-player-react](/libs/folder-player-react/src/lib/parse-filename.ts) есть парсер эпизодов. Общий импорт пакета подтягивает UI, а корень folder-scan зависит от Node и Electron.

## Приёмка

- [x] Один набор функций используется на обеих платформах. Есть тесты на номера 2 и 10, OVA, SP, год, разрешение и разные сезоны.
- [x] Проверены старые тесты и публичные импорты. В графе общего кода нет Node, Electron, DOM, Chakra или React Native.

## План

1. Зафиксировать поведение parseEpisodeInfo, parseEpisodeNumber, бонусов и сортировки тестами на FPA-002 и существующих примерах. Проверить чистую точку @letar/folder-scan/media-extensions.
2. Вынести чистые функции и минимальные типы в подходящий независимый экспорт @letar/*, при необходимости создать ядро генератором new-lib. Старые импорты сохранить реэкспортом. Отделить относительное имя от непрозрачного идентификатора источника.

## Журнал

- 2026-12-28: Общий экспорт @letar/folder-scan/season, сохранены старые импорты. 118 тестов сканера и 38 тестов React прошли.

## Итог

Общий экспорт @letar/folder-scan/season, сохранены старые импорты. 118 тестов сканера и 38 тестов React прошли.
