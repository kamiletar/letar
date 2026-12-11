'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export interface UseResendCountdownConfig {
  /** Начальное значение таймера в секундах (по умолчанию 60) */
  initialSeconds?: number
}

export interface UseResendCountdownResult {
  /** Оставшееся количество секунд */
  secondsLeft: number
  /** Можно ли отправить повторно */
  canResend: boolean
  /** Сбросить таймер на начальное значение */
  reset: () => void
  /** Начать отсчёт с указанного значения */
  start: (seconds?: number) => void
}

/**
 * Хук для управления таймером между повторными отправками.
 *
 * @example
 * ```tsx
 * const { secondsLeft, canResend, reset } = useResendCountdown({ initialSeconds: 60 })
 *
 * const handleResend = async () => {
 *   await resendPin()
 *   reset()
 * }
 *
 * return canResend ? (
 *   <Button onClick={handleResend}>Отправить повторно</Button>
 * ) : (
 *   <Text>Повторно через {secondsLeft} сек</Text>
 * )
 * ```
 */
export function useResendCountdown(config: UseResendCountdownConfig = {}): UseResendCountdownResult {
  const { initialSeconds = 60 } = config
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds)
  const deadline = useRef<number | null>(null)

  // Обратный отсчёт
  useEffect(() => {
    if (secondsLeft <= 0) {
      return
    }

    deadline.current ??= Date.now() + secondsLeft * 1000
    const timer = setInterval(() => {
      const now = Date.now()
      setSecondsLeft(Math.max(0, Math.ceil(((deadline.current ?? now) - now) / 1000)))
    }, 1000)

    return () => clearInterval(timer)
  }, [secondsLeft])

  const reset = useCallback(() => {
    deadline.current = Date.now() + initialSeconds * 1000
    setSecondsLeft(initialSeconds)
  }, [initialSeconds])

  const start = useCallback(
    (seconds?: number) => {
      const remaining = seconds ?? initialSeconds
      deadline.current = Date.now() + remaining * 1000
      setSecondsLeft(remaining)
    },
    [initialSeconds],
  )

  return {
    secondsLeft,
    canResend: secondsLeft <= 0,
    reset,
    start,
  }
}
