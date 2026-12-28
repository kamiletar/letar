import { useState } from 'react'
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native'

export function seekSeconds(x: number, width: number, duration: number) {
  return width > 0 && duration > 0 ? Math.max(0, Math.min(x / width, 1)) * duration : 0
}

export function SeekBar({ currentTime, duration, onSeek, onFeedback }: {
  currentTime: number
  duration: number
  onSeek: (time: number) => void
  onFeedback?: () => void
}) {
  const [width, setWidth] = useState(0)
  const [preview, setPreview] = useState<number | null>(null)
  const value = preview ?? currentTime
  const offset = seekSeconds(value, duration, width)
  function apply(time: number) {
    setPreview(null)
    if (duration <= 0) { return }
    onSeek(Math.max(0, Math.min(duration, time)))
    onFeedback?.()
  }
  return (
    <View
      style={styles.range}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Позиция видео"
      accessibilityValue={{ min: 0, max: Math.ceil(duration), now: Math.floor(Math.min(value, duration)) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => apply(currentTime + (e.nativeEvent.actionName === 'increment' ? 10 : -10))}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => width > 0 && duration > 0}
      onResponderGrant={(e) => setPreview(seekSeconds(e.nativeEvent.locationX, width, duration))}
      onResponderMove={(e) => setPreview(seekSeconds(e.nativeEvent.locationX, width, duration))}
      onResponderRelease={(e) => apply(seekSeconds(e.nativeEvent.locationX, width, duration))}
      onResponderTerminate={() => setPreview(null)}
    >
      <View style={styles.rail} pointerEvents="none">
        <View style={[styles.fill, { width: offset }]} />
        <View style={[styles.knob, { left: offset - 7 }]} />
      </View>
    </View>
  )
}

export interface TrackOption {
  disabled?: boolean
  id: string
  label: string
}
export function TrackMenu({ title, options, selected, onCancel, onSelect, onFeedback }: {
  title: string
  options: TrackOption[]
  selected: string | null
  onCancel: () => void
  onSelect: (id: string) => void
  onFeedback?: () => void
}) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.shade}>
        <View style={styles.menu}>
          <Text style={styles.title}>{title}</Text>
          <FlatList
            data={options}
            extraData={selected}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ checked: item.id === selected }}
                accessibilityLabel={item.label}
                style={[styles.row, item.id === selected && styles.selected]}
                onPress={() => {
                  onSelect(item.id)
                  onFeedback?.()
                }}
              >
                <Text style={styles.text}>{item.id === selected ? '✓  ' : ''}{item.label}</Text>
              </Pressable>
            )}
          />
          <Pressable accessibilityRole="button" onPress={onCancel} style={styles.row}>
            <Text style={styles.cancel}>Отмена</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}
const styles = StyleSheet.create({
  range: { flex: 1, minWidth: 64, height: 48, justifyContent: 'center', marginHorizontal: 12 },
  rail: { height: 5, borderRadius: 3, backgroundColor: '#354766' },
  fill: { height: 5, borderRadius: 3, backgroundColor: '#aac6ff' },
  knob: { width: 14, height: 14, position: 'absolute', top: -5, borderRadius: 7, backgroundColor: '#dbe9ff' },
  shade: {
    flex: 1,
    backgroundColor: '#000a',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  menu: { width: '100%', maxWidth: 540, maxHeight: '100%', backgroundColor: '#1d2232', borderRadius: 22, padding: 14 },
  title: { fontSize: 20, fontWeight: '700', color: '#f7f8ff', padding: 10 },
  row: { minHeight: 48, padding: 12, borderRadius: 12, justifyContent: 'center' },
  text: { color: '#f7f8ff', fontSize: 16 },
  selected: { backgroundColor: '#375a99' },
  cancel: { color: '#b9ceff', fontSize: 16, textAlign: 'center' },
})
