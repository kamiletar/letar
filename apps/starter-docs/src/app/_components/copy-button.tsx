'use client'

import { useState } from 'react'

export function CopyButton({ value }: { value: string }) {
  const [status, setStatus] = useState('Копировать')

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('Скопировано')
    } catch {
      setStatus('Выделите текст вручную')
    }
  }

  return <button type="button" onClick={copy} aria-live="polite">{status}</button>
}
