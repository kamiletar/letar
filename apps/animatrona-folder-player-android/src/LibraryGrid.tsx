import {
  ArrowDownAZ,
  ArrowLeft,
  ArrowUpZA,
  Clapperboard,
  Ellipsis,
  EllipsisVertical,
  Folder,
  History as Recent,
  Play,
  Search,
  X,
} from 'lucide-react-native'
import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  BackHandler,
  FlatList,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native'
import { clock } from './continuation'
import { gridColumns, gridFolders, gridVideos, searchGrid, type Tile, videoCount } from './grid'
import type { History } from './history'
import { Preview } from './Preview'
import type { ScanState } from './scan'

type Library = Extract<ScanState, { status: 'ready' }>
type Mode = 'videos' | 'later' | 'history'
type Props = {
  scan: Library
  current?: Library['collections'][number]
  history?: History | null
  persist?: () => Promise<boolean>
  choose: (path: string | null) => void
  browse: (path?: string, id?: string) => void
  manage: () => void
  play: (path: string, id: string, restart?: boolean) => void
}

const accent = '#e55a0c'
const ink = '#25262b'
const muted = '#666972'

function IconButton({ label, action, icon: Icon }: { label: string; action: () => void; icon: typeof Search }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={action} style={styles.icon}>
      <Icon size={22} color={muted} />
    </Pressable>
  )
}

export function LibraryGrid(p: Props) {
  const { width, height, fontScale } = useWindowDimensions()
  const columns = gridColumns(width, fontScale)
  const [query, search] = useState<string | null>(null)
  const [mode, setMode] = useState<Mode>('videos')
  const [order, sort] = useState<0 | 1 | -1>(0)
  const [, redraw] = useState(0)
  const nested = !!p.current && p.scan.collections.length > 1
  const history = p.history
  const videos = useMemo(() => gridVideos(p.scan.collections), [p.scan])
  const folders = useMemo(() => gridFolders(p.scan.collections), [p.scan])
  const feed = p.current ? videos.filter((t) => t.path === p.current?.path) : videos
  const timestamp = (item: Tile) => history?.progress(item.key)?.updatedAt ?? 0
  const term = query?.trim()
  const source = mode === 'history'
    ? feed.filter(timestamp).sort((a, b) => timestamp(b) - timestamp(a))
    : mode === 'later'
    ? feed.filter((t) => history?.later(t.key))
    : p.current || term
    ? feed
    : folders
  const rows = searchGrid(source, term)
  if (order !== 0 && mode !== 'history') {
    rows.sort((a, b) => order * a.title.localeCompare(b.title, 'ru', { numeric: true }))
  }
  const recent = history?.latest(feed.flatMap((t) => t.covers))
  const quick = mode === 'videos' && !term && recent ? feed.find((t) => t.key === recent.id) : rows[0]
  function switchMode(next: Mode) {
    search(null)
    setMode(next)
  }
  function back() {
    if (query !== null) { search(null) }
    else if (mode !== 'videos') { switchMode('videos') }
    else if (nested) { p.choose(null) }
    else { return false }
    return true
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', back)
    return () => sub.remove()
  })
  function open(tile: Tile, restart = false) {
    if (!tile.video) {
      switchMode('videos')
      p.choose(tile.path)
      return
    }
    p.play(tile.path, tile.video.id, restart)
  }
  function quickPlay(tile: Tile) {
    const target = tile.video ?? history?.latest(videos.filter((t) => t.path === tile.path).flatMap((t) => t.covers))
      ?? tile.covers[0]
    if (target) { p.play(tile.path, target.id) }
  }
  async function toggleLater(tile: Tile) {
    if (!history || !p.persist) { return }
    history.toggleLater(tile.key)
    redraw((n) => n + 1)
    if (!await p.persist().catch(() => false)) {
      history.toggleLater(tile.key)
      redraw((n) => n + 1)
      Alert.alert('Не удалось сохранить список')
    }
  }
  function more(tile: Tile) {
    if (!tile.video) {
      Alert.alert(tile.title, videoCount(tile.count), [
        { text: 'Открыть', onPress: () => open(tile) },
        { text: 'Смотреть', onPress: () => quickPlay(tile) },
        { text: 'Список серий', onPress: () => p.browse(tile.path) },
      ], { cancelable: true })
      return
    }
    Alert.alert(tile.video.relativePath, undefined, [
      { text: 'С начала', onPress: () => open(tile, true) },
      { text: 'Дорожки', onPress: () => p.browse(tile.path, tile.key) },
      ...(history
        ? [{
          text: history.later(tile.key) ? 'Убрать из отложенных' : 'Смотреть позже',
          onPress: () => void toggleLater(tile),
        }]
        : []),
    ], { cancelable: true })
  }
  function tileView({ item }: { item: Tile }) {
    const progress = history?.progress(item.key)
    const number = item.video?.episodeNumber
    const title = p.current && typeof number === 'number' ? 'Серия ' + String(number).padStart(2, '0') : item.title
    const detail = !item.video ? videoCount(item.count) : progress
      ? clock(progress.time) + ' / ' + clock(progress.duration)
      : title !== item.title
      ? item.title
      : item.path
    return (
      <View style={{ width: (100 / columns + '%') as `${number}%`, paddingHorizontal: 10, marginBottom: 19 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={item.title + ', ' + detail}
          onPress={() => open(item)}
          onLongPress={() => more(item)}
          style={({ pressed }) => ({ opacity: pressed ? 0.68 : 1 })}
        >
          <Preview tile={item} progress={progress ? progress.time / progress.duration : 0} />
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {!!detail && <Text style={styles.detail} numberOfLines={1}>{detail}</Text>}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={'Действия · ' + item.title}
          onPress={() => more(item)}
          style={styles.menu}
        >
          <View style={styles.dots}>
            <EllipsisVertical color="white" size={19} />
          </View>
        </Pressable>
      </View>
    )
  }
  const footer = [
    {
      icon: Clapperboard,
      name: 'Видео',
      active: mode !== 'history',
      action: () => {
        switchMode('videos')
        if (nested) { p.choose(null) }
      },
    },
    { icon: Folder, name: 'Обзор', active: false, action: () => p.browse() },
    { icon: Recent, name: 'История', active: mode === 'history', action: () => switchMode('history') },
    { icon: Ellipsis, name: 'Ещё', active: false, action: p.manage },
  ]
  const inset = width > height ? 22 : 0
  return (
    <View style={[styles.page, { paddingTop: StatusBar.currentHeight ?? 24 }]}>
      <StatusBar barStyle="dark-content" />
      <View style={[styles.toolbar, { paddingHorizontal: inset + 6 }]}>
        {nested || mode === 'history'
          ? <IconButton label="Назад" action={back} icon={ArrowLeft} />
          : (
            <View style={styles.mark}>
              <Folder color="#5366ed" fill="#5366ed" size={29} />
              <Play size={12} color="#fff" fill="#fff" style={styles.markPlay} />
            </View>
          )}
        {query !== null
          ? (
            <TextInput
              accessibilityLabel="Поиск видео"
              placeholder="Поиск видео"
              placeholderTextColor={muted}
              style={styles.search}
              value={query}
              onChangeText={search}
              autoFocus
            />
          )
          : (
            <Text numberOfLines={1} style={styles.brand}>
              {mode === 'history' ? 'История' : nested ? p.current?.path || 'Видео в корне' : 'Animatrona Player'}
            </Text>
          )}
        <IconButton
          label={query !== null ? 'Закрыть поиск' : 'Поиск'}
          icon={query !== null ? X : Search}
          action={() => search(query === null ? '' : null)}
        />
        {mode !== 'history' && (
          <IconButton
            label="Сортировка"
            icon={order === 1 ? ArrowUpZA : ArrowDownAZ}
            action={() => sort(order === 1 ? -1 : 1)}
          />
        )}
        <IconButton label="Управление папками" icon={EllipsisVertical} action={p.manage} />
      </View>
      {mode !== 'history' && (
        <View style={[styles.tabs, { justifyContent: width > height ? 'center' : 'flex-start' }]}>
          {(['videos', 'later'] as const).map((key) => (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected: key === mode }}
              style={[styles.tab, key === mode && styles.active]}
              onPress={() => switchMode(key)}
            >
              <Text style={[styles.tabText, key === mode && styles.orange]}>
                {key === 'videos' ? 'ВИДЕО' : 'СМОТРЕТЬ ПОЗЖЕ'}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.body}>
        <FlatList
          key={columns + mode + (p.current?.path ?? '')}
          data={rows}
          numColumns={columns}
          keyExtractor={(item) => item.key}
          renderItem={tileView}
          initialNumToRender={columns * 2}
          windowSize={3}
          contentContainerStyle={styles.grid}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={p.scan.skipped > 0
            ? <Text style={styles.empty}>Часть папки пропущена. Проверьте доступ.</Text>
            : undefined}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {term
                ? 'Ничего не найдено'
                : mode === 'later'
                ? 'В меню видео выберите «Смотреть позже»'
                : mode === 'history'
                ? 'Здесь появятся просмотренные видео'
                : 'Видео не найдены'}
            </Text>
          }
        />
        {quick && quick.count > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={'Смотреть · ' + quick.title}
            style={[styles.fab, { right: inset + 16 }]}
            onPress={() => quickPlay(quick)}
          >
            <Play size={26} color="#fff" fill="#fff" />
          </Pressable>
        )}
      </View>
      <View style={[styles.footer, { paddingHorizontal: inset }]}>
        {footer.map(({ icon: Icon, name, active, action }) => (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={action}
            style={styles.nav}
          >
            <Icon color={active ? accent : muted} size={22} />
            <Text numberOfLines={1} style={[styles.navText, active && styles.orange]}>{name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  )
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#fff' },
  toolbar: { flexDirection: 'row', alignItems: 'center', minHeight: 50 },
  icon: { height: 48, width: 44, alignItems: 'center', justifyContent: 'center' },
  mark: { width: 46, alignItems: 'center', justifyContent: 'center' },
  markPlay: { position: 'absolute', top: 10, left: 18 },
  brand: { flex: 1, fontSize: 19, fontWeight: '600', color: ink },
  search: { flex: 1, color: ink, fontSize: 17 },
  tabs: { flexDirection: 'row', paddingHorizontal: 10, gap: 12, elevation: 3, backgroundColor: '#fff' },
  tab: { paddingHorizontal: 12, paddingVertical: 13, borderBottomWidth: 3, borderColor: 'transparent' },
  active: { borderColor: accent },
  tabText: { fontSize: 13, letterSpacing: 1, fontWeight: '600', color: muted },
  body: { flex: 1, backgroundColor: '#fafafa' },
  grid: { paddingHorizontal: 9, paddingTop: 15, paddingBottom: 72 },
  title: { fontSize: 16, fontWeight: '500', color: ink, marginTop: 5 },
  detail: { color: muted, fontSize: 12, marginTop: 1 },
  menu: { position: 'absolute', top: 0, right: 10, height: 44, width: 44, alignItems: 'flex-end', padding: 5 },
  dots: { borderRadius: 15, padding: 3, backgroundColor: '#0005' },
  fab: {
    position: 'absolute',
    bottom: 16,
    width: 56,
    height: 56,
    elevation: 5,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ff6c10',
  },
  footer: {
    flexDirection: 'row',
    elevation: 7,
    paddingBottom: 24,
    backgroundColor: '#fff',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: '#ddd',
  },
  nav: { flex: 1, minHeight: 55, alignItems: 'center', justifyContent: 'center', gap: 3 },
  navText: { fontSize: 12, color: muted },
  orange: { color: accent, fontWeight: '700' },
  empty: { textAlign: 'center', padding: 25, color: muted, fontSize: 16 },
})
