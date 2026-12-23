## Шаг 3 — Открытие файлов: ассоциации + single instance lock

Нужно, если приложение открывает файлы (плеер, просмотрщик, редактор). Главный вход в такое
приложение — **двойной щелчок по файлу**, а не иконка, поэтому это не «потом», а часть первой
версии.

**1. Ассоциации в `electron-builder.yml`:**

```yaml
fileAssociations:
  - ext: [mkv, mp4]
    name: Video
    description: Видеофайл
    role: Viewer # macOS
    icon: resources/icon.ico
```

**2. Приём пути к файлу в main-процессе — три разных канала:**

```typescript
// Windows/Linux: путь приходит в argv при холодном старте.
// В dev первый аргумент — путь к скрипту, поэтому срезаем его через process.defaultApp
function fileFromArgv(argv: string[]): string | undefined {
  const args = process.defaultApp ? argv.slice(2) : argv.slice(1)
  return args.find((arg) => !arg.startsWith('--'))
}

// macOS: только событие, argv пустой. Вешать ДО whenReady — иначе событие потеряется
app.on('open-file', (event, filePath) => {
  event.preventDefault()
  openFile(filePath)
})

// Приложение уже запущено — второй экземпляр не нужен, путь передаём первому
const gotTheLock = app.requestSingleInstanceLock()
if (!gotTheLock) {
  app.quit()
} else {
  app.on('second-instance', (_event, argv) => {
    const filePath = fileFromArgv(argv)
    if (filePath) {
      openFile(filePath)
    }
    // Развернуть и сфокусировать окно — иначе клик по файлу выглядит как «ничего не произошло»
    const win = BrowserWindow.getAllWindows()[0]
    if (win) {
      if (win.isMinimized()) {
        win.restore()
      }
      win.show()
      win.focus()
    }
  })
}
```

⚠️ **Путь может прийти раньше, чем renderer готов его принять.** Складывай его в переменную
(`pendingFile`) и отдавай renderer'у, когда тот сам запросит через IPC — иначе первый файл при
холодном старте молча теряется. Рабочий образец этого паттерна (для deep links, но логика та же) —
`apps/animatrona/main/services/deep-link.ts`: `pendingAction` + отдача по запросу renderer'а.

Если нужен ещё и свой URL-протокол (`myapp://...`) — `app.setAsDefaultProtocolClient` из того же
файла, там же различие dev/prod.
