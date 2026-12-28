import type { ReactElement } from 'react'
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import type { ScanState } from './scan'

type Index = Extract<ScanState, { status: 'ready' }>['index']
type Item = Index['episodes'][number]
type Tracks = Index['tracks']
type Selection = { onWatch: (id: string) => void; selected: string | null; onSelect: (id: string) => void }

export function ScanFeedback(
  { state, onRetry, onCancel }: { state: ScanState; onRetry: () => void; onCancel: () => void },
) {
  const reading = state.status === 'reading'
  const message = reading
    ? 'Сканируем папку… Файлов: ' + state.count
    : state.status === 'error'
    ? 'Не удалось прочитать папку. Проверьте доступ.'
    : state.status !== 'ready'
    ? 'Сканирование остановлено'
    : [
      state.skipped ? 'Часть папки пропущена. Проверьте доступ и обновите список.' : '',
      state.index.issues.length ? 'Дорожек для проверки: ' + state.index.issues.length : '',
    ].filter(Boolean).join('\n')
  return (
    <View>
      {message ? <Text accessibilityLiveRegion="polite" style={styles.meta}>{message}</Text> : null}
      <Pressable accessibilityRole="button" onPress={reading ? onCancel : onRetry} style={styles.action}>
        <Text style={styles.accent}>{reading ? 'Остановить' : 'Обновить список'}</Text>
      </Pressable>
    </View>
  )
}

export function EpisodeRow(
  { item, tracks, selected, onSelect, onWatch, heading }: Selection & { item: Item; tracks: Tracks; heading?: string },
) {
  const expanded = item.id === selected
  const audio = tracks.filter((t) => t.kind === 'audio').length
  const info = tracks.length
    ? 'Внешние дорожки · звук: ' + audio + ' · субтитры: ' + (tracks.length - audio)
    : 'Встроенные дорожки — в плеере'
  const number = item.episodeNumber === null ? '—' : String(item.episodeNumber).padStart(2, '0')
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={[
          heading,
          item.relativePath,
          info,
          ...(expanded
            ? tracks.map((t) => t.groupName ?? t.language)
            : []),
        ].filter(Boolean).join(', ')}
        onPress={() => onSelect(item.id)}
      >
        {heading ? <Text style={styles.section}>{heading}</Text> : null}
        <View style={[styles.row, expanded && styles.active]}>
          <Text style={styles.number}>{number}</Text>
          <View style={styles.body}>
            <Text style={styles.title} numberOfLines={expanded ? undefined : 2}>{item.relativePath}</Text>
            <Text style={styles.meta}>{info}</Text>
            {expanded && tracks.map((t) => (
              <Text key={t.id} style={styles.track}>
                {[
                  t.kind === 'audio'
                    ? 'Звук'
                    : t.subtitleType === 'signs'
                    ? 'Надписи'
                    : t.subtitleType === 'songs'
                    ? 'Песни'
                    : 'Субтитры',
                  t.groupName,
                  t.language === 'und' ? null : t.language,
                ].filter(Boolean).join(' · ')}
              </Text>
            ))}
            {expanded && !tracks.length ? <Text style={styles.track}>Внешних дорожек нет</Text> : null}
          </View>
          <Text style={styles.accent}>{expanded ? '−' : '+'}</Text>
        </View>
      </Pressable>
      {expanded
        ? (
          <Pressable style={styles.action} accessibilityRole="button" onPress={() => onWatch(item.id)}>
            <Text style={styles.accent}>Открыть серию</Text>
          </Pressable>
        )
        : null}
    </View>
  )
}

type Collections = Extract<ScanState, { status: 'ready' }>['collections']
export function SeriesList(
  { collections, header, choose }: { collections: Collections; header: ReactElement; choose: (path: string) => void },
) {
  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={collections}
      keyExtractor={(item) => 'series:' + item.path}
      ListHeaderComponent={
        <View>
          {header}
          <Text style={styles.section}>Сериалы и папки · {collections.length}</Text>
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => choose(item.path)}
          style={styles.row}
        >
          <View style={styles.body}>
            <Text style={styles.title}>{item.path || 'Видео в корне'}</Text>
            <Text style={styles.meta}>
              Серии · {item.index.episodes.length}
              {item.index.bonusVideos.length ? '   Бонусы · ' + item.index.bonusVideos.length : ''}
              {item.index.issues.length ? '   Проверить дорожки · ' + item.index.issues.length : ''}
            </Text>
          </View>
          <Text style={styles.accent}>›</Text>
        </Pressable>
      )}
    />
  )
}

export function Catalog(
  { index, selected, onSelect, onWatch, header }: Selection & { index: Index; header: ReactElement | null },
) {
  const byVideo = new Map<string, Tracks>()
  for (const track of index.tracks) {
    const group = byVideo.get(track.videoId) ?? []
    group.push(track)
    byVideo.set(track.videoId, group)
  }
  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      ListHeaderComponent={header ?? undefined}
      data={[...index.episodes, ...index.bonusVideos]}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={<Text style={styles.meta}>Серии не найдены</Text>}
      renderItem={({ item }) => (
        <EpisodeRow
          item={item}
          tracks={byVideo.get(item.id) ?? []}
          selected={selected}
          onWatch={onWatch}
          onSelect={onSelect}
          heading={item === index.bonusVideos[0]
            ? 'Бонусы'
            : item === index.episodes[0]
            ? 'Серии · ' + index.episodes.length
            : undefined}
        />
      )}
    />
  )
}
const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: '#10121a' },
  content: { paddingHorizontal: 20, paddingTop: 52, paddingBottom: 60 },
  section: { color: '#f7f8ff', fontWeight: '700', fontSize: 21, marginTop: 16, marginBottom: 14 },
  row: { backgroundColor: '#1d2232', flexDirection: 'row', borderRadius: 18, padding: 16, gap: 12, marginBottom: 10 },
  active: { backgroundColor: '#263654' },
  body: { flex: 1 },
  title: { fontSize: 16, color: '#f7f8ff', fontWeight: '600' },
  number: { fontSize: 22, fontWeight: '700', color: '#b9ceff' },
  meta: { fontSize: 14, color: '#c0c5d5', marginTop: 6, lineHeight: 21 },
  track: { fontSize: 15, color: '#dbe9ff', marginTop: 10 },
  accent: { color: '#b9ceff', fontWeight: '600', fontSize: 16 },
  action: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
})
