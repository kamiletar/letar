'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export interface UseVerificationStreamConfig {
  /** Предпочтительная альтернатива адресу почты в URL. */
  streamToken?: string
  /** Адрес почты для существующих интеграций. */
  email?: string
  /** Без токена или email сервер определяет подписку по HttpOnly cookie. */
  streamUrl?: string
  enabled?: boolean
  onVerified?: () => void
}

export interface UseVerificationStreamResult {
  verifiedInOtherTab: boolean
  close: () => void
}

/** Слушает серверное подтверждение адреса. Состояние сессии проверяется отдельно. */
export function useVerificationStream(config: UseVerificationStreamConfig): UseVerificationStreamResult {
  const { streamToken, email, streamUrl = '/api/auth/verification-stream', enabled = true, onVerified } = config
  const streamKey = streamToken ?? email
  const url = streamKey ? `${streamUrl}/${encodeURIComponent(streamKey)}` : streamUrl
  const [verifiedInOtherTab, setVerifiedInOtherTab] = useState(false)
  const source = useRef<EventSource | null>(null)
  const onVerifiedRef = useRef(onVerified)

  useEffect(() => {
    onVerifiedRef.current = onVerified
  }, [onVerified])

  const close = useCallback(() => {
    source.current?.close()
    source.current = null
  }, [])

  useEffect(() => {
    if (!enabled) {
      return
    }

    let connecting = false
    function connect() {
      if (connecting) {
        return
      }
      close()
      const connection = new EventSource(url, { withCredentials: !streamKey })
      source.current = connection
      connecting = true
      connection.addEventListener('open', () => {
        connecting = false
      })
      const end = () => {
        if (source.current === connection) {
          connecting = false
          close()
        }
      }
      connection.addEventListener('message', (event) => {
        try {
          if (source.current !== connection || JSON.parse(event.data)?.verified !== true) {
            return
          }
        } catch {
          return
        }
        end()
        setVerifiedInOtherTab(true)
        onVerifiedRef.current?.()
      })
      connection.addEventListener('timeout', end)
      connection.addEventListener('error', end)
    }

    function reconnectOnVisible() {
      if (document.visibilityState === 'visible') {
        connect()
      }
    }

    connect()
    document.addEventListener('visibilitychange', reconnectOnVisible)
    return () => {
      document.removeEventListener('visibilitychange', reconnectOnVisible)
      close()
    }
  }, [close, enabled, streamKey, url])

  return { verifiedInOtherTab, close }
}
