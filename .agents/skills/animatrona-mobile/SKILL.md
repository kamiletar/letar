---
name: animatrona-mobile
description: Воркфлоу разработки мобильного плеера Animatrona (React Native, Android)
disable-model-invocation: true
---

# Animatrona Mobile - Воркфлоу разработки

## Инициализация

1. Прочитай `apps/animatrona-mobile/README.md` для обзора приложения
2. ⚠️ **Очередь задач — `apps/animatrona-mobile/tasks/`** (формат — [tasks-per-file](/.claude/docs/tasks-per-file.md)).
   Прочитай [`tasks/README.md`](/apps/animatrona-mobile/tasks/README.md) и выполни
   `bun scripts/tasks.mjs next animatrona-mobile`. Вызов с id (`/animatrona-mobile MB-003`) — сразу
   `bun scripts/tasks.mjs show MB-003`. `PLAN.md` и `PLAN_COMPLETED.md` **заморожены** и остаются справкой: целиком их не
   читать, открывать только раздел из поля `source` выбранной задачи (`grep -n` и `Read` с `offset`)

## Регистрация в Agent Mail

Пройди [регистрацию в Agent Mail](/.claude/docs/project-session.md#agent-mail) под именем `animatrona-mobile-dev`.

## Учёт времени

Сразу запусти [таймер](/.claude/docs/project-session.md#старт) проекта `animatrona-mobile`.

## Действия

Для `MB-NNN` используй [порядок работы с карточкой](/.claude/docs/project-session.md#карточка).

## Координация (Animatrona Coordinator)

**После каждого значимого изменения** уведоми координатора:

Используй [протокол уведомления](/.agents/skills/animatrona-coordinator/references/messages.md)
с именем приложения `animatrona-mobile` и своей зарегистрированной identity.

Также **проверяй inbox** на задачи от координатора (topic: `animatrona-task`).

**⚠️ НЕ правь код** в `animatrona`, `animatrona-tracker`, `animatrona-tv` — только уведомляй координатора.
(`animatrona-web` выведен из эксплуатации, папки не существует — см. навык `animatrona-coordinator`.)

## После завершения задачи

`bun scripts/tasks.mjs done MB-NNN --summary "…"`, дальше общий чек-лист — `.claude/rules/app-workflow.md`.

## Проект

**Приложение:** animatrona-mobile (React Native)
**Платформа:** Android (Min SDK 24)
**Описание:** Мобильный плеер для просмотра аниме из библиотеки Animatrona Desktop

## Технологии

- React Native 0.80
- Tamagui (UI)
- React Navigation 7
- react-native-video (ExoPlayer)
- Zustand (state management)
- libass (ASS субтитры через JNI)

## Команды разработки

```bash
# Metro bundler (порт 8082 из-за конфликта с IPFS)
npx react-native start --port 8082

# ADB reverse для устройства
adb reverse tcp:8081 tcp:8082

# Сборка и установка
cd apps/animatrona-mobile/android && ./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk

# Логи
adb logcat -s ReactNativeJS:* SyncVideoView:*
```

## Особенности

- Metro bundler на порту 8082 (8081 занят IPFS/kubo)
- Нативные модули: exoplayer-ass, exoplayer-sync
- Жесты: PanResponder для touch handling
