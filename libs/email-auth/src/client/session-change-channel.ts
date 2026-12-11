'use client'

const LOCAL_EVENT = 'letar:auth-session-changed'
const MAX_RECENT_SIGNALS = 32

function channelName(scope: string): string {
  return `${LOCAL_EVENT}:${scope}`
}

function openChannel(name: string): BroadcastChannel | undefined {
  try {
    return new window.BroadcastChannel(name)
  } catch {
    return undefined
  }
}

/**
 * Сигнал перечитать сессию. Вызывай после получения новой cookie или завершённого выхода.
 * В канал попадает только случайный идентификатор события для удаления дублей.
 */
export function notifyAuthSessionChanged(scope: string): void {
  if (typeof window === 'undefined') {
    return
  }

  const name = channelName(scope)
  const signal = window.crypto?.randomUUID?.() ?? `${Date.now()}/${Math.random()}`
  const channel = openChannel(name)
  try {
    channel?.postMessage(signal)
  } catch {
    // Если канал недоступен, уведомление уйдёт через storage.
  } finally {
    channel?.close()
  }

  try {
    window.localStorage.setItem(name, signal)
  } catch {
    // Например, хранилище отключено настройками приватности.
  }

  // BroadcastChannel и storage уведомляют соседние вкладки. Эти же сигналы нужны в исходной.
  window.dispatchEvent(new CustomEvent(name, { detail: signal }))
}

export function listenForAuthSessionChanges(scope: string, onSignal: () => void): () => void {
  const name = channelName(scope)
  const channel = openChannel(name)
  const recent = new Set<string>()

  function accept(signal: unknown) {
    if (typeof signal !== 'string' || !signal || signal.length > 128 || recent.has(signal)) {
      return
    }
    recent.add(signal)
    if (recent.size > MAX_RECENT_SIGNALS) {
      const oldest = recent.values().next().value
      if (oldest !== undefined) {
        recent.delete(oldest)
      }
    }
    onSignal()
  }

  function onMessage(event: MessageEvent<unknown>) {
    accept(event.data)
  }

  function onStorage(event: StorageEvent) {
    if (event.key === name) {
      accept(event.newValue)
    }
  }

  function onLocalEvent(event: Event) {
    if (event instanceof CustomEvent) {
      accept(event.detail)
    }
  }

  channel?.addEventListener('message', onMessage)
  window.addEventListener('storage', onStorage)
  window.addEventListener(name, onLocalEvent)
  return () => {
    channel?.close()
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(name, onLocalEvent)
  }
}
