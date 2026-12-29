import { useEffect, useState } from 'react'
import { AppState, NativeModules, Platform, useWindowDimensions } from 'react-native'

const zero = { top: 0, bottom: 0, left: 0, right: 0 }
const bars: {
  display: (visible: boolean) => Promise<typeof zero | null>
  measureInsets: () => Promise<typeof zero | null>
  restore: () => void
} | undefined = NativeModules.AnimatronaBars

/** При смене ориентации обновляем отступы кнопок, сохраняя размер поверхности видео. */
function useInsets(visible?: boolean) {
  const { width, height } = useWindowDimensions()
  const [safe, setSafe] = useState(zero)
  useEffect(() => {
    let active = true
    function apply() {
      if (!bars) { return }
      const result = visible === undefined ? bars.measureInsets() : bars.display(visible)
      void result.then((value) => {
        if (active && value) { setSafe(value) }
      })
    }
    apply()
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') { apply() }
    })
    return () => {
      active = false
      sub.remove()
    }
  }, [visible, width, height])
  return safe
}

/** На Android 15+ разметка окна заходит под системные панели. */
export function useWindowInsets() {
  const safe = useInsets()
  return Platform.OS === 'android' && Platform.Version >= 35 ? safe : zero
}

export function usePlayerBars(visible: boolean) {
  const safe = useInsets(visible)
  useEffect(() => () => bars?.restore(), [])
  return safe
}
