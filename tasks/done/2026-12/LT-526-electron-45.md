---
id: LT-526
title: Перевести Windows-приложения на Electron 45
status: done
size: M
area: deps
priority: 3
blocked_by: []
owner: letar-dev
stage: ""
source: ""
created: 2026-12-27
updated: 2026-12-27
closed: 2026-12-27
---

## Что и зачем

Поднять Electron с 44.12.2 до 45.8.2 у всех шести настольных приложений.

## Приёмка

Собрать Windows-инсталляторы, проверить упакованные Electron, main и preload, нативные модули и согласованность lock-файла.

## План

## Журнал

- 2026-12-27: Nx собрал 6 Windows x64 приложений на Electron 45.8.2. Проверены версия runtime, содержимое app.asar, main и preload, Kubo и SubtitlesOctopus. Под Electron 45 загружены упакованные Koffi, NT Suspend, libSQL, Canvas и SerialPort. SQLite-шаблон Label Printer прошёл integrity_check.
- 2026-12-27: Типизация и исходный lint прошли у 6 приложений, 556 тестов прошли в 4 проектах с целью test. Для трёх целей lint убраны на время прогона сгенерированные app и renderer/out, затем возвращены. В Animatrona остались предупреждения упаковщика об отсутствующих устаревших ресурсах OrbitDB.
- 2026-12-27: Проверки зависимостей зелёные, peer-отчёт совпадает. Оба аудита показывают прежние 11 замечаний. Новых overrides/resolutions нет.

## Итог

Electron 45.8.2 проверен во всех шести Windows-пакетах.
