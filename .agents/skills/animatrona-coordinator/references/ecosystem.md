## Экосистема

### Приложения и их роли

| Приложение                 | Тип                | Плеер        | Роль                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------- | ------------------ | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `animatrona`               | Electron + Next.js | Shaka Player | Десктоп: транскодирование, публикация в IPFS, плеер, управление библиотекой                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `animatrona-tracker`       | Next.js (s2)       | Shaka Player | Трекер: каталог, модерация, пиннинг, веб-плеер, прогресс просмотра                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `animatrona-mobile`        | React Native       | ExoPlayer    | Мобильный плеер: просмотр аниме с мобильных устройств                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `animatrona-tv`            | React Native       | ExoPlayer    | TV-плеер: просмотр аниме на ТВ                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `animatrona-web`           | ~~Next.js (s2)~~   | —            | ⛔ **Выведен из эксплуатации** (был POC, функции перенесены в tracker)                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `animatrona-folder-player` | Electron + Next.js | Shaka Player | 🏝️ **Изолирован** — standalone-плеер локальных папок, без ffmpeg/IPFS, не импортирует `@letar/animatrona-types`, вне графа зависимостей и каскадов ниже                                                                                                                                                                                                                                                                                                                                                            |
| `animatrona-ipfs-player`   | Electron + Next.js | Shaka Player | Каркас создан 2026-09-08. **Только просмотр** (решение владельца) — добавить трекер в список + посмотреть раздачу по `directoryCid`, без подписок/discover/федерации/публикации. Не импортирует `@letar/animatrona-types` (нет своей библиотеки на публикацию), но **не изолирован** от `animatrona` на уровне IPFS/Kubo-кода — общая SHARED-часть (`kubo-service`/`kubo-daemon`/`peer-sync-service`/`pin-manager`) планируется через будущую `libs/ipfs-kubo-core`, план — `apps/animatrona-ipfs-player/PLAN.md` |

### Граф зависимостей

```
libs/animatrona-types/        ← SINGLE SOURCE OF TRUTH (ты владелец!)
  ├── PublishedLibrary, PublishedAnime, PublishedEpisode
  ├── AnimeManifest + 20 nested types
  ├── EpisodeManifest + 11 nested types
  └── AnimeInfo
       ↓ импортируется
  ├── animatrona (19 файлов) — генерирует манифесты, публикует, плеер (Shaka)
  ├── animatrona-tracker (6+ файлов) — каталог, модерация, плеер (Shaka), прогресс
  ├── animatrona-mobile (14 файлов) — отображает, плеер (ExoPlayer)
  └── animatrona-tv (8 файлов) — отображает, плеер (ExoPlayer)
  ⛔ animatrona-web — ВЫВЕДЕН ИЗ ЭКСПЛУАТАЦИИ

🏝️ animatrona-folder-player — НЕ импортирует, вне графа, каскады `libs/animatrona-types` его не касаются

libs/ipfs-kubo-core/         ← создана (перенос SHARED-кода — по README библиотеки)
  └── SHARED IPFS/Kubo-код, выносится из apps/animatrona/main/services/{ipfs,kubo}/
       ↓ импортируется
  ├── animatrona (после переноса SHARED-части из текущего main/services/)
  └── animatrona-ipfs-player (единственный текущий потребитель нового приложения)

⚠️ animatrona-ipfs-player НЕ импортирует libs/animatrona-types (нет своей публикуемой
библиотеки), но и не изолирован как animatrona-folder-player — как только заведётся
libs/ipfs-kubo-core, правки в её SHARED-функциях (kubo-service/kubo-daemon/peer-sync-service/
pin-manager) затрагивают оба приложения сразу, каскад нужен.
```

### Потоки данных

```
animatrona (desktop)
  │ публикует IPFS манифесты
  ├──→ animatrona-tracker API /api/anime (регистрация раздачи)
  │     │ модерация → пиннинг на relay/pinners
  │     │ веб-плеер /watch/[animeId]/[episode] (Shaka Player)
  │     └──→ animatrona-mobile (читает из IPFS через p2p / gateway)
  │     └──→ animatrona-tv (читает из IPFS через gateway)
  │
  └── IPNS публикация библиотеки
```

### Типичные каскадные изменения

| Изменение                            | Затрагивает                                                              |
| ------------------------------------ | ------------------------------------------------------------------------ |
| Новое поле в `AnimeManifest`         | tracker (каталог + плеер), mobile, tv (отображение), desktop (генерация) |
| Новое поле в `EpisodeManifest`       | tracker (плеер), mobile, tv (плеер), desktop (генерация)                 |
| Изменение плеера (Shaka)             | desktop + tracker (оба на Shaka Player)                                  |
| Изменение плеера (ExoPlayer)         | mobile + tv (оба на ExoPlayer)                                           |
| Изменение API `/api/anime` в tracker | desktop (публикация)                                                     |
| Новый тип в `PublishedLibrary`       | mobile (библиотека), tv (библиотека)                                     |
| Изменение IPFS структуры             | все приложения                                                           |
| Изменение схемы БД tracker           | только tracker (изолировано)                                             |
