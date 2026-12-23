---
paths:
  - "apps/animatrona/**"
  - "apps/*-desktop/**"
---

# Правила для Electron приложений

## Архитектура Nextron

```
apps/label-printer-desktop/
├── main/                    # Electron main process
│   ├── background.ts        # Entry point
│   ├── preload.ts           # IPC bridge
│   └── ipc/                 # IPC handlers
├── renderer/                # Next.js (UI)
│   ├── app/                 # Страницы
│   └── lib/                 # Утилиты
└── src/generated/           # ZenStack/Prisma
```

Второй пример — `apps/poster-microtext-desktop` (приватный submodule): упрощённый вариант без
Prisma/сервера — renderer собран как статический экспорт Next.js (`output: 'export'`), без Next
standalone-сервера внутри приложения; вся логика идёт через IPC. Смотри туда, когда новому
приложению не нужна БД/сложный бэкенд — там же примеры фиксов из раздела «Грабли» ниже.

## Новое приложение — через генератор

```bash
nx g @letar/generators:electron-app <name>
# с явным displayName/description/private:
nx g @letar/generators:electron-app <name> --displayName="Моё приложение" --private
```

Скаффолдит минимальный рабочий Nextron-каркас (`main/`, `renderer/` со статическим экспортом,
`nextron.config.js`, `project.json`, `electron-builder.yml`, `main/webpack.config.js`,
`scripts/dev.js`+`generate-icons.mjs`) с уже впаянными фиксами всех граблей ниже — точная версия
electron, `assetPrefix` под `file://`, `publish: null`. Версия electron/electron-builder берётся
из корневого `package.json` монорепо. Подробности и что делать дальше — в
`libs/generators/README.md` и в сгенерированном `README.md` приложения.

Генератор создаёт **минимальный** каркас без БД/сканера/автообновления — для сложного приложения
смотри `label-printer-desktop` как эталон и дописывай руками. `poster-microtext-desktop` —
пример минимального каркаса с добавленной бизнес-логикой (наглядно показывает, что и куда
дописывать после генерации).

## Main Process

```typescript
// main/background.ts
import { app, ipcMain } from 'electron'

// Регистрация IPC handlers
import './ipc/printer.handlers'
import './ipc/settings.handlers'
```

## IPC Handlers

```typescript
// main/ipc/printer.handlers.ts
import { ipcMain } from 'electron'

ipcMain.handle('printer:print', async (event, data) => {
  // Логика печати
  return { success: true }
})

ipcMain.handle('printer:status', async () => {
  return { connected: true, name: 'TSC TE210' }
})
```

## Preload Script

```typescript
// main/preload.ts
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  printer: {
    print: (data: PrintData) => ipcRenderer.invoke('printer:print', data),
    getStatus: () => ipcRenderer.invoke('printer:status'),
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    save: (settings: Settings) => ipcRenderer.invoke('settings:save', settings),
  },
})
```

## Renderer (Next.js)

```typescript
// renderer/lib/electron.ts
declare global {
  interface Window {
    electronAPI: {
      printer: {
        print: (data: PrintData) => Promise<PrintResult>
        getStatus: () => Promise<PrinterStatus>
      }
    }
  }
}

// Использование
const status = await window.electronAPI.printer.getStatus()
```

## Shared библиотека

Используй `@letar/label-printer-core` для:

- GS1Parser — парсинг кодов
- ImageGeneratorService — генерация этикеток
- TSPLService — команды принтера

```typescript
import { GS1Parser, ImageGeneratorService } from '@letar/label-printer-core'
```

## Правила

- Main process — только Node.js код
- Renderer — React/Next.js код
- IPC — единственный способ связи между процессами
- Preload — минимальный bridge, без бизнес-логики
- Типизация — общие типы в `renderer/types/electron.d.ts`

## Упаковка и диагностика

Перед подключением CLI или изменением упаковки прочитай
[примеры Electron и portable exe](/.claude/docs/electron-shared-runtime-and-settings-patterns.md).

## Паттерны: `shared/` для main+renderer, единый объект настроек

Два повторяющихся паттерна в Electron-приложениях монорепо — рантайм-код (не только типы) в
`shared/`, доступный обоим процессам без настройки сборки, и единый объект настроек вместо
россыпи `useState` (пропущенный элемент зависимостей — частый источник бага «настройка
сохраняется, но не участвует в пересчёте»). Оба с кодом и разбором — в
[electron-shared-runtime-and-settings-patterns](/.claude/docs/electron-shared-runtime-and-settings-patterns.md).

## Внешние бинарники (не npm-модули) в Electron-приложении

Пример — `realesrgan-ncnn-vulkan.exe` (апскейлер) в `poster-microtext-desktop`.

- **Класть в `extraResources`, а не в `files`/`asarUnpack`.** Это не модуль Node,
  требовать его через `require` не нужно — нужен путь к файлу для `spawn`.
- **Путь различается dev/prod:** prod — `process.resourcesPath`, dev —
  `app.getAppPath()`. **Не `process.cwd()`** — в dev рабочая директория зависит от того,
  чем запущено приложение. Полезно добавить override через переменную окружения:
  тогда бинарник можно подсунуть headless-прогону, не копируя его в приложение.
- **Тяжёлые ассеты держи в `.gitignore` + скрипт скачивания**, а сам скрипт поставь
  первым шагом таргета сборки. Иначе сборка зелёная только на машине, где папка
  случайно осталась с прошлого раза. Фильтром в `extraResources` клади только реально
  используемые файлы (у апскейлера из 51 МБ моделей рецепту нужны 10 МБ).
- **`spawn` со списком аргументов и БЕЗ `shell: true`** — тогда пути с пробелами и
  любые символы в именах файлов передаются как есть, экранирование не нужно.

**Вывод CLI-утилит парси с оглядкой на локаль.** `realesrgan-ncnn-vulkan` печатает
прогресс через разделитель дробной части системной локали: на русской Windows это
`0,00%`, а не `0.00%`. Регулярка на `\d+\.\d+%` молча не совпадает — прогресс-бар
стоит на нуле, ошибки при этом нет. Лови оба разделителя: `/(\d+[.,]\d+)\s*%/`.

**Вулкан-приложения на ноутбуке по умолчанию могут уехать на интегрированную видеокарту.**
`-g auto` у ncnn-утилит выбирает устройство сам, и iGPU (id 0) вполне может выиграть у
дискретной (id 1) — разница в скорости кратная. Если утилита печатает список устройств
(обычно только в начале реального прогона), опроси его прогоном на картинке 16×16 и
предлагай дискретную как значение по умолчанию.
