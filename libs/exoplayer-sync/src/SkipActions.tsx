import { Pressable, StyleSheet, Text, View } from 'react-native'

/** Действия над заставкой остаются доступными при скрытой панели управления. */
export function SkipActions({ actions, select, controlsVisible }: {
  actions: readonly { label: string; target: number | 'next' }[]
  select: (target: number | 'next') => void
  controlsVisible: boolean
}) {
  if (!actions.length) { return null }
  return (
    <View pointerEvents="box-none" style={[styles.row, { top: controlsVisible ? 84 : 16 }]}>
      {actions.map(({ label, target }, index) => (
        <Pressable
          key={label}
          accessibilityRole="button"
          onPress={() => select(target)}
          style={({ pressed }) => [styles.button, index === 0 && styles.primary, pressed && styles.pressed]}
        >
          <Text style={[styles.text, index === 0 && styles.dark]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  )
}
const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    right: 14,
    left: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 8,
  },
  button: {
    backgroundColor: '#10121aeb',
    borderRadius: 24,
    minHeight: 48,
    paddingHorizontal: 15,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ffffff70',
  },
  primary: { backgroundColor: '#d8e4ff' },
  pressed: { opacity: 0.72 },
  text: { fontWeight: '600', color: '#ffffff', fontSize: 14 },
  dark: { color: '#152547' },
})
