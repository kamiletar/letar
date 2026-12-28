import { useEffect, useMemo, useState } from 'react'
import { Alert, AppState, NativeModules, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Watch } from './PlaybackScreen'

import { createScanner, type ScanState } from './scan'

import { Catalog, ScanFeedback } from './Catalog'

import { library, type LibraryAction } from './library'
const port = NativeModules.SeasonFolder
export function App() {
  const [session, setSession] = useState<Awaited<ReturnType<typeof library>> | null>(null)
  function apply(value: Awaited<ReturnType<typeof library>>) {
    setFolder(value.folder)
    setSession(value)
    setBusy(false)
  }
  const [folder, setFolder] = useState<{ name: string | null; error: string }>({ name: null, error: '' })
  const [watch, setWatch] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(true)
  const [scan, setScan] = useState<ScanState>({ status: 'reading', count: 0 })
  const scanner = useMemo(() => createScanner(NativeModules.SeasonFolder, setScan), [])
  useEffect(() => {
    if (folder.name && !busy) { void scanner.start() }
    return scanner.dispose
  }, [folder, busy, scanner])
  async function run(action: LibraryAction, tree?: string) {
    scanner.dispose()
    setScan({ status: 'reading', count: 0 })
    if (action !== 'restore') { setSelected(null) }
    setBusy(true)
    apply(await library(port, action, folder.name, tree))
  }
  useEffect(() => {
    let active = true
    void library(port, 'restore', null).then((restored) => {
      if (active) {
        apply(restored)
      }
    })
    return () => {
      active = false
    }
  }, [])
  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active' && !busy && !watch) { void run('restore') }
    })
    return () => sub.remove()
  }, [busy, folder.name, watch])
  const header = (
    <View>
      <Text style={styles.brand}>ANIMATRONA / PLAYER</Text>
      {!folder.name && (
        <View style={styles.folder}>
          <View style={styles.tab} />
          <View style={styles.play} />
        </View>
      )}
      <Text style={styles.title}>{folder.name ?? 'Папка сезона'}</Text>
      {folder.error || !folder.name
        ? (
          <Text accessibilityLiveRegion="polite" style={styles.description}>
            {folder.error
              || 'Выберите папку с сериями, озвучкой и субтитрами. Если Android не даёт выбрать «Загрузки», откройте в них папку сезона.'}
          </Text>
        )
        : null}
      {folder.name && !busy
        ? <ScanFeedback state={scan} onCancel={scanner.cancel} onRetry={() => void run('restore')} />
        : null}
      <View style={folder.name ? styles.actions : undefined}>
        <Pressable
          disabled={busy}
          accessibilityRole="button"
          onPress={() => void run('choose')}
          style={(
            { pressed },
          ) => [folder.name ? styles.secondary : styles.primary, { opacity: busy || pressed ? 0.65 : 1 }]}
        >
          <Text style={folder.name ? styles.brand : styles.button}>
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
      </View>
      {!busy
        && session?.recent.map((item, i) => (
          <Pressable
            accessibilityRole="button"
            key={item.tree}
            style={styles.secondary}
            onPress={() => void run('recent', item.tree)}
          >
            <Text style={styles.brand}>Недавние · {i + 1} · {item.name}</Text>
          </Pressable>
        ))}
      {!busy && session && (session.recent.length > 0 || session.history) && (
        <Pressable
          accessibilityRole="button"
          style={styles.secondary}
          onPress={() =>
            Alert.alert(
              'Очистить историю?',
              'Позиции и настройки будут удалены, доступ к папкам будет отозван. Медиафайлы останутся на месте.',
              [{ text: 'Отмена', style: 'cancel' }, {
                text: 'Очистить',
                onPress: () => void run('clear'),
              }],
            )}
        >
          <Text style={styles.brand}>Очистить историю</Text>
        </Pressable>
      )}
    </View>
  )
  if (folder.name && !busy && scan.status === 'ready') {
    if (watch) {
      return (
        <Watch
          history={session?.history}
          persist={session?.persist}
          key={watch}
          id={watch}
          index={scan.index}
          close={() => setWatch(null)}
        />
      )
    }
    return (
      <Catalog
        onWatch={setWatch}
        header={header}
        index={scan.index}
        selected={selected}
        onSelect={(id) => setSelected((current) => current === id ? null : id)}
      />
    )
  }
  return <ScrollView contentContainerStyle={styles.page}>{header}</ScrollView>
}
const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  page: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingVertical: 72,
    backgroundColor: '#10121a',
  },
  brand: { color: '#aac6ff', fontWeight: '600', letterSpacing: 0.6, fontSize: 14 },
  title: { marginTop: 14, fontSize: 27, color: '#f7f8ff', fontWeight: '700' },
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
  secondary: { alignItems: 'center', paddingVertical: 16, paddingHorizontal: 4, maxWidth: 490 },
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
