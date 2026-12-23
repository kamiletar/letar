---
paths:
  - "apps/animatrona/**/*"
---

# Animatrona — Desktop приложение для аниме

## Описание

Electron приложение для импорта, транскодирования и просмотра аниме-контента. Использует FFmpeg для обработки видео.

## Архитектура

Electron main находится в `main/`, обработчики в `main/ipc/`, мосты в `main/preload/`.
Интерфейс Next.js и Chakra UI в `renderer/`, сгенерированная схема в
`renderer/src/generated/`. Версии проверяй по манифесту приложения и lock-файлу.

## IPC каналы

```typescript
// Основные каналы
'app:getVersion' // Версия приложения
'dialog:selectFile' // Выбор файла
'dialog:selectFolder' // Выбор папки
'ffmpeg:probe' // Анализ медиафайла
'ffmpeg:transcode' // Транскодирование
'ffmpeg:merge' // Сборка MKV
```

## Особенности

- **GPU ускорение** — av1_nvenc для NVIDIA
- **ASS субтитры** — через SubtitlesOctopus
- **Шрифты** — автоматическое извлечение из MKV

## База данных

Сначала прочитай [правила SQLite](animatrona-db.md). После миграции и генерации
обнови шаблон через `nx db:template animatrona`.

## Документация

- См. `apps/animatrona/README.md`
- Очередь — `bun scripts/tasks.mjs next animatrona`.
- См. `.claude/docs/electron-sqlite.md` — архитектура миграций
- См. [animatrona-db-manifest-dual-source.md](/.claude/docs/animatrona-db-manifest-dual-source.md) — поля `Episode.spriteCid`/`vttCid`/`chaptersCid`, дублированные в БД и в IPFS-манифесте: билдер directoryCid читает с приоритетом БД, а retranscode не обновляет колонки, из-за чего в directoryCid может уехать устаревший CID
- См. [animatrona-dual-build-alias-drift.md](/.claude/docs/animatrona-dual-build-alias-drift.md) — `apps/animatrona/main/` собирается webpack (`animatrona:build`) и esbuild (`animatrona-main:build`) независимо, каждый со своим списком `@letar/*`-алиасов (`webpack.config.js` `resolve.alias` vs `tsconfig.json` `paths`) — новый `@letar/*`-импорт в `main/` требует правки обоих файлов
- См. [electron-monorepo-shared-releases.md](/.claude/docs/electron-monorepo-shared-releases.md) — релизы публикуются напрямую в `kamiletar/letar` (тег `animatrona-v<semver>`, workflow `.github/workflows/release-animatrona.yml`), не в отдельный `kamiletar/animatrona` (устаревшая схема, снята 2026-09-13); рантайм-поиск своего релиза — `@letar/electron-monorepo-updater` в `main/updater.ts`
- См. [nvenc-web-video-codec-ladder.md](/.claude/docs/nvenc-web-video-codec-ladder.md) — ловушки `ffmpeg` + NVENC: `-tf_level` только 0/4 и ≥ 4 B-кадров, предел `-rc-lookahead` (~51), `-highbitdepth 1` вместо `-pix_fmt` на CUDA-пути; единый набор NVENC-аргументов для VideoPool и VMAF-сэмплов — `main/ffmpeg/nvenc-args.ts`
- → Skill: `pwa-offline` для offline паттернов (будущее)
