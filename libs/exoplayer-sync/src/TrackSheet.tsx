import { Check, ChevronDown, ChevronUp } from 'lucide-react-native'
import { useState } from 'react'
import { FlatList, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import type { TrackOption } from './controls'
import { useWindowInsets } from './usePlayerBars'

interface Group {
  options: TrackOption[]
  selected?: string
  onSelect: (id: string) => void
  extra?: TrackOption[]
}

/** Короткие списки занимают только высоту содержимого, длинные прокручиваются независимо. */
function TrackGroup({ title, group, limit, wide }: { wide: boolean; title: string; group: Group; limit: number }) {
  const [expanded, setExpanded] = useState(false)
  const more = !!group.extra?.length
  const rows = expanded ? [...group.extra ?? [], ...group.options] : group.options
  return (
    <View style={[styles.group, { maxHeight: limit }, wide && styles.column]}>
      <Pressable
        disabled={!more}
        accessibilityRole={more ? 'button' : 'header'}
        accessibilityState={more ? { expanded } : undefined}
        accessibilityLabel={title}
        onPress={() => setExpanded(!expanded)}
        style={styles.heading}
      >
        <Text style={styles.title}>{title}</Text>
        {more && (expanded ? <ChevronUp color="#fff" size={20} /> : <ChevronDown color="#fff" size={20} />)}
      </Pressable>
      <FlatList
        data={rows}
        extraData={group.selected}
        keyExtractor={(item) => item.id}
        style={styles.list}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => {
          const action = expanded && index < (group.extra?.length ?? 0)
          const checked = !action && item.id === group.selected
          return (
            <Pressable
              accessibilityRole={action ? 'button' : 'radio'}
              disabled={item.disabled}
              accessibilityState={action ? undefined : { checked, disabled: item.disabled }}
              accessibilityLabel={item.label}
              onPress={() => group.onSelect(item.id)}
              style={(
                { pressed },
              ) => [styles.row, item.disabled && { opacity: 0.45 }, action && styles.extra, pressed && styles.pressed]}
            >
              <View style={styles.mark}>{checked && <Check size={21} color="#fff" strokeWidth={3} />}</View>
              <Text style={[styles.text, checked && styles.checked]}>{item.label}</Text>
            </Pressable>
          )
        }}
      />
    </View>
  )
}

/** Одна панель для обеих дорожек. Воспроизведением управляет только родитель. */
export function TrackSheet({ audio, subtitles, onClose }: { audio: Group; subtitles: Group; onClose: () => void }) {
  const { width, height } = useWindowDimensions()
  const safe = useWindowInsets()
  const wide = width > height && width - safe.left - safe.right >= 540
  const limit = (height - safe.top - safe.bottom) * (wide ? 0.8 : 0.4)
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.container}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Закрыть выбор дорожек"
        />
        <View
          style={[styles.sheet, wide && styles.wide, {
            paddingBottom: Math.max(16, safe.bottom),
            paddingLeft: safe.left + (wide ? 14 : 0),
            paddingRight: safe.right + (wide ? 14 : 0),
          }]}
        >
          {audio.options.length > 0 && <TrackGroup wide={wide} title="Аудио" group={audio} limit={limit} />}
          {audio.options.length > 0 && <View style={wide ? styles.vertical : styles.horizontal} />}
          <TrackGroup wide={wide} title="Субтитры" group={subtitles} limit={limit} />
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.28)' },
  sheet: {
    backgroundColor: 'rgba(9,10,14,0.94)',
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
    overflow: 'hidden',
  },
  wide: { flexDirection: 'row', alignItems: 'flex-start' },
  group: { flexShrink: 1, minWidth: 0 },
  column: { flex: 1 },
  heading: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  title: { fontSize: 18, fontWeight: '600', color: '#fff' },
  list: { flexGrow: 0, flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 50, paddingRight: 16, paddingVertical: 10 },
  mark: { width: 54, alignItems: 'center' },
  text: { fontSize: 16, color: '#b9bac2', flex: 1 },
  checked: { color: '#fff', fontWeight: '600' },
  extra: { backgroundColor: '#22232a' },
  pressed: { backgroundColor: '#373945' },
  horizontal: { height: 1, backgroundColor: '#393a42', marginVertical: 6 },
  vertical: { width: 1, alignSelf: 'stretch', backgroundColor: '#393a42', marginHorizontal: 6 },
})
