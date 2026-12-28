import { useEffect, useState } from 'react'
import { AppState, NativeModules, useWindowDimensions } from 'react-native'

const zero = { top: 0, bottom: 0, left: 0, right: 0 }
const bars: { display: (visible: boolean) => Promise<typeof zero | null>; restore: () => void } | undefined =
  NativeModules.AnimatronaBars

/** При смене ориентации обновляем отступы кнопок, сохраняя размер поверхности видео. */
export function usePlayerBars(visible: boolean) {
  const { width, height } = useWindowDimensions()
  const [safe, setSafe] = useState(zero)
  useEffect(() => {
    let active = true
    function apply() {
      void bars?.display(visible).then((value) => {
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
  useEffect(() => () => bars?.restore(), [])
  return safe
}
