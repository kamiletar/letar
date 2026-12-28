import { useEffect, useMemo, useState } from 'react'
import { AppState, NativeModules, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { folderAction, type FolderPort } from './folder'

import { createScanner, type ScanState } from './scan'

function summary(state: ScanState) {
  if (state.status === 'reading') { return 'Сканируем папку… Файлов: ' + state.count }
  if (state.status === 'error') { return 'Не удалось прочитать папку. Проверьте доступ и повторите.' }
  if (state.status !== 'ready') { return 'Сканирование остановлено' }
  const { episodes, tracks, issues, bonusVideos } = state.index
  const audio = tracks.filter((t) => t.kind === 'audio').length
  return [
    episodes.length ? 'Серий и спецвыпусков: ' + episodes.length : 'Серии не найдены',
    bonusVideos.length ? 'Бонусов: ' + bonusVideos.length : '',
    'Внешний звук: ' + audio + ' · Субтитры: ' + (tracks.length - audio),
    issues.length ? 'Требуют проверки: ' + issues.length : '',
    state.skipped ? 'Часть папки пропущена. Проверьте доступ и обновите список.' : '',
  ].filter(Boolean).join('\n')
}

export function App() {
  const [folder, setFolder] = useState<{ name: string | null; error: string }>({ name: null, error: '' })
  const [busy, setBusy] = useState(true)
  const [scan, setScan] = useState<ScanState>({ status: 'reading', count: 0 })
  const scanner = useMemo(() => createScanner(NativeModules.SeasonFolder, setScan), [])
  useEffect(() => {
    if (folder.name && !busy) { void scanner.start() }
    return scanner.dispose
  }, [folder, busy, scanner])
  async function run(action: keyof FolderPort) {
    scanner.dispose()
    setBusy(true)
    setFolder(await folderAction(NativeModules.SeasonFolder, action, folder.name))
    setBusy(false)
  }
  useEffect(() => {
    let active = true
    void folderAction(NativeModules.SeasonFolder, 'restore', null).then((restored) => {
      if (active) {
        setFolder(restored)
        setBusy(false)
      }
    })
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active' && !busy) { void run('restore') }
    })
    return () => sub.remove()
  }, [busy, folder.name])
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={styles.brand}>ANIMATRONA / PLAYER</Text>
      <View style={styles.folder}>
        <View style={styles.tab} />
        <View style={styles.play} />
      </View>
      <Text style={styles.title}>{folder.name ?? 'Папка сезона'}</Text>
      <Text accessibilityLiveRegion="polite" style={styles.description}>
        {folder.error || (folder.name
          ? summary(scan)
          : 'Выберите папку с сериями, озвучкой и субтитрами. Если Android не даёт выбрать «Загрузки», откройте в них папку сезона.')}
      </Text>
      {folder.name && !busy && (
        <Pressable
          accessibilityRole="button"
          style={styles.secondary}
          onPress={() => scan.status === 'reading' ? scanner.cancel() : void run('restore')}
        >
          <Text style={styles.brand}>{scan.status === 'reading' ? 'Остановить' : 'Обновить список'}</Text>
        </Pressable>
      )}
      <Pressable
        disabled={busy}
        accessibilityRole="button"
        onPress={() => void run('choose')}
        style={({ pressed }) => [styles.primary, { opacity: busy || pressed ? 0.65 : 1 }]}
      >
        <Text style={styles.button}>
          {busy ? 'Проверяем доступ…' : folder.name ? 'Сменить папку' : 'Выбрать папку'}
        </Text>
      </Pressable>
      {(folder.name || folder.error)
        ? (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => void run('forget')}
            style={styles.secondary}
          >
            <Text style={styles.brand}>Забыть папку</Text>
          </Pressable>
        )
        : null}
    </ScrollView>
  )
}
const styles = StyleSheet.create({
  page: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingVertical: 72,
    backgroundColor: '#10121a',
  },
  brand: { color: '#aac6ff', fontWeight: '600', letterSpacing: 1.5, fontSize: 14 },
  title: { fontSize: 32, color: '#f7f8ff', fontWeight: '700' },
  description: { fontSize: 17, lineHeight: 25, color: '#c0c5d5', marginTop: 14, marginBottom: 30, maxWidth: 490 },
  primary: {
    paddingVertical: 16,
    paddingHorizontal: 22,
    backgroundColor: '#b9ceff',
    borderRadius: 18,
    alignItems: 'center',
    maxWidth: 490,
  },
  button: { color: '#152547', fontSize: 17, fontWeight: '700' },
  secondary: { alignItems: 'center', padding: 18, maxWidth: 490 },
  folder: {
    width: 88,
    height: 59,
    borderRadius: 12,
    borderTopLeftRadius: 0,
    backgroundColor: '#a5bfff',
    marginTop: 62,
    marginBottom: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tab: {
    position: 'absolute',
    top: -10,
    left: 0,
    width: 39,
    height: 14,
    backgroundColor: '#a5bfff',
    borderTopLeftRadius: 9,
    borderTopRightRadius: 9,
  },
  play: {
    borderLeftColor: '#152547',
    borderLeftWidth: 17,
    borderTopWidth: 11,
    borderBottomWidth: 11,
    borderColor: 'transparent',
  },
})
