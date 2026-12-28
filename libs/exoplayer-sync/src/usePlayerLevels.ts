import { useCallback, useEffect, useRef, useState } from 'react'
import { NativeModules } from 'react-native'

const levels: {
  read: () => Promise<{ brightness: number; volume: number }>
  volume: (value: number) => void
  brightness: (value: number) => void
} = NativeModules.AnimatronaLevels

export function usePlayerLevels() {
  const [values, setValues] = useState({ brightness: 0.5, volume: 0 })
  const [volumeBoost, setVolumeBoost] = useState(0)
  const revision = useRef(0)
  const cancelRead = useCallback(() => {
    revision.current++
  }, [])
  const refresh = useCallback(() => {
    const token = ++revision.current
    void levels.read().then((next) => {
      if (revision.current !== token) { return }
      setValues(next)
      if (next.volume < 1) { setVolumeBoost(0) }
    }).catch(() => undefined)
  }, [])
  useEffect(() => {
    refresh()
    return () => {
      cancelRead()
      levels.brightness(-1)
    }
  }, [refresh, cancelRead])
  function setVolume(volume: number) {
    cancelRead()
    setValues((last) => ({ ...last, volume }))
    levels.volume(volume)
  }
  function setBrightness(brightness: number) {
    cancelRead()
    setValues((last) => ({ ...last, brightness }))
    levels.brightness(brightness)
  }
  return { ...values, volumeBoost, setVolumeBoost, setVolume, setBrightness, refresh }
}
