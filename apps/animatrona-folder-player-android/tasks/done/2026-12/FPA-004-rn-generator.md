---
id: FPA-004
title: Подготовить генератор Letar для автономного React Native приложения
status: done
size: M
area: workspace
priority: 2
blocked_by: []
owner: animatrona-folder-player-dev
stage: ""
source: План первого выпуска в RuStore, FPA-001
created: 2026-12-28
updated: 2026-12-28
closed: 2026-12-28
---

## Что и зачем

У [генераторов Letar](/libs/generators/generators.json) при аудите нет отдельного шаблона Android. Не клонировать существующее приложение вместе с серверной логикой.

## Приёмка

- [x] Тесты покрывают создание, повторный запуск и коллизию. Содержимое tasks/ побайтно сохранено.
- [x] Пробное приложение проходит сборку debug и проверки проекта на Windows. В шаблоне нет ключей, серверов и кода Animatrona.

## План

1. Сверить актуальные генераторы и [настройки Mobile](/apps/animatrona-mobile/project.json). При наличии подходящего генератора проверить его и переиспользовать. Иначе расширить @letar/generators тонкой обёрткой над совместимым шаблоном React Native с общими настройками Nx, Metro, Gradle и Codegen.
2. Начать с теста генерации в каталог с tasks/. Сохранить очередь, отклонять конфликт исходников и applicationId. Проверить публичный режим и изоляцию от секретов.

## Журнал

- 2026-12-28: Сгенерировано отдельное приложение со своей очередью. 157 тестов, lint, oxlint и typecheck:tsgo прошли с --excludeTaskDependencies из-за чужого расхождения compatibility manifest в letar-nx. На Windows успешно собран debug с JS, aapt подтвердил отсутствие сетевых и системных разрешений.

## Итог

Сгенерировано отдельное приложение со своей очередью. 157 тестов, lint, oxlint и typecheck:tsgo прошли с --excludeTaskDependencies из-за чужого расхождения compatibility manifest в letar-nx. На Windows успешно собран debug с JS, aapt подтвердил отсутствие сетевых и системных разрешений.
