'use client'

import { useState } from 'react'

export function CopyButton({
  value,
  label = 'Копировать',
  className,
}: { value: string; label?: string; className?: string }) {
  const [status, setStatus] = useState(label)

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setStatus('Скопировано')
    } catch {
      setStatus('Выделите текст вручную')
    }
  }

  return <button type="button" className={className} onClick={copy} aria-live="polite">{status}</button>
}
