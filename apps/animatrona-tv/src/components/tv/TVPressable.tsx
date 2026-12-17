import { type ComponentRef, useCallback } from 'react'
import { Pressable, type PressableProps } from 'react-native'

interface TVPressableProps extends PressableProps {
  preferFocus?: boolean
}

export function TVPressable({ preferFocus = false, disabled, ...props }: TVPressableProps) {
  const focusRef = useCallback((view: ComponentRef<typeof Pressable> | null) => {
    if (!view || !preferFocus || disabled) { return }

    // Нативный View должен успеть попасть в дерево перед запросом фокуса.
    const frame = requestAnimationFrame(() => view.focus())
    return () => cancelAnimationFrame(frame)
  }, [preferFocus, disabled])

  return <Pressable {...props} disabled={disabled} ref={focusRef} />
}
