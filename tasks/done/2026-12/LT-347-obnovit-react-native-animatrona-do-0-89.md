---
id: LT-347
title: Обновить React Native Animatrona до 0.89.1
status: done
size: M
area: infra
priority: 3
blocked_by: []
owner: infra-dev-rn089
stage: ""
source: ""
created: 2026-12-16
updated: 2026-12-16
closed: 2026-12-16
---

## Что и зачем

Перевести общий React Native и приложения Animatrona Mobile и TV на 0.89.1, согласовать Metro,
Hermes и Android SDK. Проверить разделение Babel для веба и Metro в LT-345.

## Приёмка

- Оба React Native приложения проходят проверки типов и собирают Android-бандлы.
- Собираются отладочные Android APK. На TV начальный фокус задаётся через поддерживаемый View API.
- Lock-файл зафиксирован, проверки зависимостей проходят.

## План

1. Синхронизировать семейство React Native, CLI и Hermes.
2. Обновить Android и перенести начальный фокус TV.
3. Проверить сборку Metro, Android APK, тесты и целостность зависимостей.

## Журнал

- 2026-12-16: Metro 0.88.2 собрал production-бандлы Mobile и TV. Nx подтвердил format, lint, typecheck и 48 тестов. Изолированный прогон Babel 8 для веба с Babel 7 в Metro описан в LT-345.
- 2026-12-16: Для RN 0.89 нужны Reanimated 4.8.1 и Worklets 0.14.2. ExoPlayer ASS и Sync подключаются в Gradle и MainApplication вручную, поэтому исключены из Android-автолинковки.
- 2026-12-16: Проверен ARM64 APK TV, aapt подтверждает targetSdkVersion 37. Для обеих production-сборок проверена генерация байткода Hermes.
- 2026-12-16: Gradle 9.4.1 на SDK 37 собрал оба debug APK. Проверены манифесты и arm64-v8a через aapt. Запуск APK и фокус на физическом устройстве в этом прогоне не проверялись. Bun Audit сообщает те же пять moderate, что на исходном main.

## Итог

React Native 0.89.1, Metro 0.88.2, совместимые Reanimated и Worklets. Собраны Android APK и production-бандлы обоих приложений. Разделение Babel проверено, перенос веб-конфигураций учтён в LT-345.
