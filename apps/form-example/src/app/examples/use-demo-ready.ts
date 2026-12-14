'use client'

import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}

/** До подключения обработчиков формы браузер может принять ввод и потерять его при гидратации. */
export function useDemoReady() {
  return useSyncExternalStore(subscribe, () => true, () => false)
}
