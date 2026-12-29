import { useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  AppState,
  BackHandler,
  Image,
  NativeModules,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { About } from './About'
import { accent } from './brand'
import { clock } from './continuation'
import { LibraryGrid } from './LibraryGrid'
import { Watch } from './PlaybackScreen'

import { createScanner, type ScanState } from './scan'

import { Catalog, ScanFeedback, SeriesList } from './Catalog'

import { library, type LibraryAction } from './library'
const port = NativeModules.SeasonFolder
export function App() {
  const { height, fontScale } = useWindowDimensions()
  const shortScreen = height < 540 * Math.max(1, fontScale)
  const [session, setSession] = useState<Awaited<ReturnType<typeof library>> | null>(null)
  function apply(value: Awaited<ReturnType<typeof library>>) {
    setManage(false)
    setFolder(value.folder)
    setSession(value)
    setBusy(false)
  }
  const [folder, setFolder] = useState<{ name: string | null; error: string }>({ name: null, error: '' })
  const [browse, setBrowse] = useState(false)
  const [manage, setManage] = useState(false)
  const [path, setPath] = useState<string | null>(null)
  const [startMode, setStartMode] = useState<'manual' | 'continue' | 'restart' | 'next'>('manual')
  const [locked, setLocked] = useState(false)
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
    if (action !== 'restore') {
      setBrowse(false)
      setSelected(null)
      setPath(null)
    }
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
    if (busy || watch || !folder.name || scan.status !== 'ready') { return }
    let active = true
    const sub = AppState.addEventListener('change', (next) => {
      if (next !== 'active') { return }
      void port.checkAccess().catch(() => {
        if (active) { void run('restore') }
      })
    })
    return () => {
      active = false
      sub.remove()
    }
  }, [busy, folder.name, watch, scan.status])
  const multiple = scan.status === 'ready' && scan.collections.length > 1
  const current = scan.status === 'ready'
    ? (multiple ? scan.collections.find((item) => item.path === path) : scan.collections[0])
    : undefined
  function toSeries() {
    setPath(null)
    setSelected(null)
  }
  useEffect(() => {
    if (watch || (!browse && !manage)) { return }
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (manage) { setManage(false) }
      else if (multiple && current) { toSeries() }
      else { setBrowse(false) }
      return true
    })
    return () => handler.remove()
  }, [multiple, current, watch, manage, browse])
  const compact = !!folder.name && !busy && scan.status === 'ready'
  const recent = scan.status === 'ready' && !watch && !manage
    ? session?.history?.latest(
      current ? current.index.episodes : scan.collections.flatMap((group) => group.index.episodes),
    )
    : undefined
  const resume = recent ? Math.floor(session?.history?.resume(recent.id) ?? 0) : 0
  function openRecent(mode: 'continue' | 'restart') {
    if (!recent || scan.status !== 'ready') { return }
    const group = scan.collections.find((item) => item.index.episodes.some((e) => e.id === recent.id))
    if (!group) { return }
    setStartMode(mode)
    setPath(group.path)
    setSelected(recent.id)
    setWatch(recent.id)
  }
  const continueCard = recent && resume > 0
    ? (
      <View style={styles.resume}>
        <Text numberOfLines={1} style={styles.brand}>{recent.relativePath}</Text>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" style={styles.secondary} onPress={() => openRecent('continue')}>
            <Text style={styles.brand}>Продолжить с {clock(resume)}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={styles.secondary} onPress={() => openRecent('restart')}>
            <Text style={styles.brand}>С начала</Text>
          </Pressable>
        </View>
      </View>
    )
    : null
  const header = (
    <View>
      {browse && !manage && (
        <Pressable
          accessibilityRole="button"
          onPress={() => setBrowse(false)}
          style={styles.secondary}
        >
          <Text style={styles.brand}>‹ К сетке видео</Text>
        </Pressable>
      )}
      {compact
        ? (
          <View style={styles.bar}>
            <Text accessibilityRole="header" style={styles.heading} numberOfLines={1}>{folder.name}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: manage }}
              onPress={() => setManage(!manage)}
              style={styles.secondary}
            >
              <Text style={styles.brand}>{manage ? 'Свернуть' : 'Управление папками'}</Text>
            </Pressable>
          </View>
        )
        : !shortScreen && (
          <View style={styles.identity}>
            {!folder.name && (
              <Image
                accessible={false}
                style={styles.logo}
                source={require('../android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png')}
              />
            )}
            <Text style={styles.brand}>Animatrona Player</Text>
          </View>
        )}
      {continueCard}
      {!compact && <Text accessibilityRole="header" style={styles.title}>{folder.name ?? 'Аниме из папки'}</Text>}
      {folder.error || !folder.name
        ? (
          <Text accessibilityLiveRegion="polite" style={[styles.description, shortScreen && styles.shortDescription]}>
            {folder.error
              || 'Выберите папку с сериями. Плеер найдёт озвучку и субтитры в её подпапках.'}
          </Text>
        )
        : null}
      {compact && scan.status === 'ready' && scan.skipped > 0 && !manage
        ? <Text style={styles.description}>Часть папки пропущена. Проверьте доступ.</Text>
        : null}
      {(!compact || manage) && (
        <>
          {folder.name && !busy
            ? (
              <ScanFeedback
                state={scan.status === 'ready' && current ? { ...scan, index: current.index } : scan}
                onCancel={scanner.cancel}
                onRetry={() => void run('restore')}
              />
            )
            : null}
          <View style={folder.name ? styles.actions : undefined}>
            <Pressable
              accessibilityState={{ disabled: busy, busy }}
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
                  accessibilityState={{ disabled: busy, busy }}
                  disabled={busy}
                  onPress={() => void run('forget')}
                  style={styles.secondary}
                >
                  <Text style={styles.brand}>Забыть папку</Text>
                </Pressable>
              )
              : null}
          </View>
          {!folder.name && !folder.error && !busy && (
            <Text style={styles.hint}>
              Не получается выбрать «Загрузки»? Откройте внутри папку с сериями и выберите её.
            </Text>
          )}
          <About />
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
        </>
      )}
    </View>
  )
  if (busy || (folder.name && scan.status === 'reading')) {
    return (
      <View style={styles.loading}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator color={accent} accessibilityLabel="Загрузка библиотеки" />
        {!busy && (
          <Pressable accessibilityRole="button" onPress={scanner.cancel} style={styles.secondary}>
            <Text style={{ color: accent }}>Остановить</Text>
          </Pressable>
        )}
      </View>
    )
  }
  if (folder.name && scan.status === 'ready') {
    if (!watch && manage) {
      return <ScrollView contentContainerStyle={[styles.page, shortScreen && styles.shortPage]}>{header}</ScrollView>
    }
    if (!watch && !browse) {
      return (
        <LibraryGrid
          scan={scan}
          refresh={() => void scanner.refresh(scan)}
          current={current}
          history={session?.history}
          choose={(p) => {
            setSelected(null)
            setPath(p)
          }}
          manage={() => setManage(true)}
          browse={(p, id) => {
            if (p !== undefined) { setPath(p) }
            setSelected(id ?? null)
            setBrowse(true)
          }}
          play={(p, id, restart) => {
            setStartMode(restart ? 'restart' : 'continue')
            setPath(p)
            setSelected(id)
            setWatch(id)
          }}
        />
      )
    }
    if (!current) {
      return (
        <SeriesList
          collections={scan.collections}
          header={header}
          choose={(p) => {
            setManage(false)
            setPath(p)
          }}
        />
      )
    }
    if (watch) {
      return (
        <Watch
          locked={locked}
          setLocked={setLocked}
          startMode={startMode}
          changeEpisode={(id, auto) => {
            setStartMode(auto ? 'next' : 'manual')
            setSelected(id)
            setWatch(id)
          }}
          collection={current.path}
          history={session?.history}
          persist={session?.persist}
          id={watch}
          index={current.index}
          close={() => {
            setLocked(false)
            setWatch(null)
            setBrowse(false)
          }}
        />
      )
    }
    return (
      <Catalog
        onWatch={(id) => {
          setStartMode('manual')
          setWatch(id)
        }}
        header={multiple
          ? (
            <View>
              <Pressable accessibilityRole="button" style={styles.secondary} onPress={toSeries}>
                <Text style={styles.brand}>‹ Все сериалы</Text>
              </Pressable>
              <Text style={styles.title}>{current.path || 'Видео в корне'}</Text>
              {continueCard}
            </View>
          )
          : header}
        index={current.index}
        selected={selected}
        onSelect={(id) => setSelected((current) => current === id ? null : id)}
      />
    )
  }
  return <ScrollView contentContainerStyle={[styles.page, shortScreen && styles.shortPage]}>{header}</ScrollView>
}
const styles = StyleSheet.create({
  loading: { flex: 1, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  resume: { backgroundColor: '#1d2943', paddingHorizontal: 16, paddingTop: 14, borderRadius: 18, marginTop: 14 },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heading: { flex: 1, fontSize: 23, color: '#f7f8ff', fontWeight: '700' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  page: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 30,
    paddingVertical: 48,
    backgroundColor: '#10121a',
  },
  shortPage: { paddingVertical: 36 },
  shortDescription: { marginBottom: 16, maxWidth: 720 },
  brand: { color: '#ffd299', fontWeight: '600', letterSpacing: 0.6, fontSize: 14 },
  title: { marginTop: 14, fontSize: 27, color: '#f7f8ff', fontWeight: '700' },
  description: { fontSize: 17, lineHeight: 25, color: '#c0c5d5', marginTop: 14, marginBottom: 30, maxWidth: 490 },
  primary: {
    paddingVertical: 16,
    paddingHorizontal: 22,
    backgroundColor: '#ffc275',
    borderRadius: 18,
    alignItems: 'center',
    maxWidth: 490,
  },
  button: { color: '#152547', fontSize: 17, fontWeight: '700' },
  secondary: { alignItems: 'center', paddingVertical: 16, paddingHorizontal: 4, maxWidth: 490 },
  identity: { alignItems: 'flex-start', gap: 16, marginBottom: 8 },
  logo: { width: 88, height: 88 },
  hint: { color: '#bec4d5', fontSize: 15, marginTop: 20, marginBottom: 4, maxWidth: 490 },
})
