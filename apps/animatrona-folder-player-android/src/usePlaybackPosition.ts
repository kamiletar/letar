import type { SyncVideoPlayerRef } from '@letar/exoplayer-sync'
import { useRef, useState } from 'react'
import { createPosition, type PositionStore } from './position'

export function usePlaybackPosition(store: PositionStore, setError: (message: string) => void) {
  const [position, setPosition] = useState(0)
  const [duration, setDuration] = useState(0)
  // Watch монтируется с key={id}, поэтому история и источник принадлежат одной серии.
  const ref = useRef<SyncVideoPlayerRef>(null)
  const [playback] = useState(() =>
    createPosition({
      ...store,
      display: setPosition,
      onFailure: () => setError('Не удалось сохранить позицию просмотра.'),
    })
  )
  function sendSeek(target: number) {
    ref.current?.seek(target)
  }
  function seek(seconds: number) {
    playback.seek(seconds, sendSeek)
  }
  function load(seconds: number, restart: boolean) {
    if (seconds > 0) { setDuration(seconds) }
    return playback.load(seconds, restart, sendSeek)
  }
  return { ref, position, duration, playback, load, seek }
}
