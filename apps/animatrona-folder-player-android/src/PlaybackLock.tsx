import { Lock } from 'lucide-react-native'
import { useEffect, useRef, useState } from 'react'
import { AppState, DeviceEventEmitter, NativeModules, Pressable, StyleSheet, Text, View } from 'react-native'
import { createUnlockSequence, UNLOCK_MS } from './unlock'

export function PlaybackLock({ unlock, top, right }: { unlock: () => void; top: number; right: number }) {
  const latest = useRef(unlock)
  const [hint, showHint] = useState(true)
  const [started, start] = useState<number | null>(null)
  const [remaining, setRemaining] = useState(UNLOCK_MS)
  useEffect(() => {
    latest.current = unlock
  }, [unlock])
  useEffect(() => {
    let press = createUnlockSequence()
    const subscription = DeviceEventEmitter.addListener(
      'PlayerVolumeKey',
      ({ up, at }: { up: boolean; at: number }) => {
        if (press(up, at)) { latest.current() }
        else { showHint(true) }
      },
    )
    const state = AppState.addEventListener('change', () => {
      press = createUnlockSequence()
      start(null)
    })
    const keys = NativeModules.PlaybackKeys
    keys.enable(true)
    return () => {
      keys.enable(false)
      subscription.remove()
      state.remove()
    }
  }, [])
  useEffect(() => {
    if (!hint) { return }
    const timer = setTimeout(() => showHint(false), 3500)
    return () => clearTimeout(timer)
  }, [hint])
  useEffect(() => {
    if (started === null) { return }
    const timer = setInterval(() => setRemaining(Math.max(0, UNLOCK_MS - (Date.now() - started))), 80)
    return () => clearInterval(timer)
  }, [started])
  return (
    <View style={[styles.row, { top: top + 10, right: right + 16 }]}>
      {(hint || started !== null) && (
        <Text style={styles.hint} pointerEvents="none">
          {started === null
            ? 'Громкость  +  −  +  или удерживайте замок 2 с'
            : 'Разблокировка · ' + (remaining / 1000).toFixed(1).replace('.', ',') + ' с'}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Разблокировать управление"
        accessibilityHint="Удерживайте две секунды или нажмите громкость плюс, минус, плюс"
        style={styles.button}
        delayLongPress={UNLOCK_MS}
        onPressIn={() => {
          setRemaining(UNLOCK_MS)
          start(Date.now())
        }}
        onPressOut={() => start(null)}
        onPress={() => showHint(true)}
        onLongPress={() => {
          if (started !== null && AppState.currentState === 'active') { unlock() }
        }}
      >
        <Lock size={22} color="#fff" />
      </Pressable>
    </View>
  )
}
const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    left: 18,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 10,
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2d3748dd',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: { flexShrink: 1, backgroundColor: '#10121aee', color: '#fff', fontSize: 14, padding: 10, borderRadius: 12 },
})
