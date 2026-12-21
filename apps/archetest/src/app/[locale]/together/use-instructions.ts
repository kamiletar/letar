'use client'

import { useEffect, useRef, useState } from 'react'
import { instructionRequest } from '../_components/instruction-history'
import type { InstructionResponse } from '../_lib/instruction-store'
import type { Kind } from './model'

export interface Exchange {
  viewer: string
  roomId: string
  revision: number
}
type Shared = Extract<InstructionResponse, { status: 'read' }>
interface Snapshot {
  key: string
  data?: Shared
  busy?: boolean
  error?: boolean
}

/** Текст существует только в открытом сравнении. Запоздавший ответ из прежней вкладки
 * или темы не может восстановить показ после отзыва или потери связи. */
export function useInstructions(exchange: Exchange | undefined, kind: Kind) {
  const { viewer, roomId, revision } = exchange ?? {}
  const key = JSON.stringify([viewer, roomId, revision, kind])
  const [state, set] = useState<Snapshot>()
  const action = useRef<(value: boolean) => void>(undefined)

  useEffect(() => {
    if (!viewer || !roomId) { return }
    let generation = 0
    let active: Shared | undefined
    let timer: number
    const clear = () => {
      ++generation
      window.clearTimeout(timer)
      active = undefined
      action.current = undefined
    }
    const refresh = (value?: boolean) => {
      const previous = active
      clear()
      if (document.hidden || !navigator.onLine) {
        set(undefined)
        return
      }
      const ticket = generation
      const agreeing = value !== undefined && !!previous
      if (!agreeing && previous) {
        active = previous
        action.current = refresh
      }
      if (agreeing) { set({ key, data: previous, busy: true }) }
      timer = window.setTimeout(() => {
        clear()
        set({ key, error: true })
        timer = window.setTimeout(refresh, 5000)
      }, 8000)
      void instructionRequest(
        agreeing
          ? {
            op: 'agree',
            viewer,
            roomId,
            kind,
            agree: value,
            publicationId: previous.publication?.id ?? null,
            outgoingId: previous.outgoing?.id ?? null,
          }
          : { op: 'read', viewer, roomId, kind },
      ).then((response) => {
        if (ticket !== generation) { return }
        window.clearTimeout(timer)
        if (response.status === 'agreed') {
          refresh()
          return
        }
        if (response.status === 'read') {
          active = response
          action.current = refresh
          set({ key, data: response })
        } else {
          clear()
          set({ key, error: true })
        }
        timer = window.setTimeout(refresh, 5000)
      })
    }
    const hide = () => {
      clear()
      set(undefined)
    }
    const reload = () => {
      hide()
      refresh()
    }
    window.addEventListener('pagehide', hide)
    window.addEventListener('pageshow', reload)
    window.addEventListener('offline', hide)
    window.addEventListener('online', reload)
    document.addEventListener('visibilitychange', reload)
    reload()
    return () => {
      clear()
      window.removeEventListener('pagehide', hide)
      window.removeEventListener('pageshow', reload)
      window.removeEventListener('offline', hide)
      window.removeEventListener('online', reload)
      document.removeEventListener('visibilitychange', reload)
    }
  }, [viewer, roomId, key, kind])
  const current = state?.key === key ? state : undefined
  const data = current?.data
  return {
    shared: data?.publication || data?.outgoing ? data : undefined,
    pending: !!exchange && !current,
    failed: !!current?.error,
    busy: !!current?.busy,
    onAgree: (value: boolean) => action.current?.(value),
  }
}
