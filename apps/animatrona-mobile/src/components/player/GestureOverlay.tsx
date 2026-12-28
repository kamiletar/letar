import { Haptics } from '@/services/haptics'
import { formatDuration } from '@letar/animatrona-shared'
import {
  GestureOverlay as SharedOverlay,
  type GestureOverlayProps as SharedProps,
} from '@letar/exoplayer-sync/GestureOverlay'

export type GestureOverlayProps = Omit<SharedProps, 'formatDuration' | 'onFeedback'>

/** В Mobile сохраняем собственные настройки тактильного отклика. */
export function GestureOverlay(props: GestureOverlayProps) {
  return <SharedOverlay {...props} formatDuration={formatDuration} onFeedback={(strength) => Haptics[strength]()} />
}
