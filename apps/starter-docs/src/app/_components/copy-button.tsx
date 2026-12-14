'use client'

import { useEffect, useRef, useState } from 'react'

export function CopyButton({
  value,
  label = 'Копировать',
  context,
  className,
  onCopyError,
}: {
  value: string
  label?: string
  context?: string
  className?: string
  onCopyError?: () => void
}) {
  const [status, setStatus] = useState('')
  const reset = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const attempt = useRef(0)

  useEffect(() => () => {
    clearTimeout(reset.current)
    attempt.current += 1
  }, [])

  async function copy() {
    const current = ++attempt.current
    clearTimeout(reset.current)
    setStatus('')
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      if (current !== attempt.current) { return }
      onCopyError?.()
      setStatus('Выделите текст вручную')
      return
    }

    if (current !== attempt.current) { return }
    setStatus('Скопировано')
    reset.current = setTimeout(() => setStatus(''), 2000)
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={copy}
        aria-label={context ? `${label}: ${context}` : undefined}
      >
        {label}
      </button>
      <span className="copy-status" role="status">{status}</span>
    </>
  )
}
