'use client'

import { useRef } from 'react'

import { codexPrompt, codexSetup } from '@/app/_quickstart'

import { CopyButton } from './copy-button'

export function CodexPrompt() {
  const details = useRef<HTMLDetailsElement>(null)
  const prompt = useRef<HTMLPreElement>(null)

  function revealPrompt() {
    if (details.current) { details.current.open = true }
    prompt.current?.scrollIntoView({ block: 'nearest' })
  }

  return (
    <div className="codex-prompt">
      <p>{codexSetup}</p>
      <CopyButton
        value={codexPrompt}
        label="Скопировать промпт для Codex"
        className="button prompt-copy"
        onCopyError={revealPrompt}
      />
      <details ref={details}>
        <summary>Показать промпт</summary>
        <pre ref={prompt} tabIndex={0}><code>{codexPrompt}</code></pre>
      </details>
    </div>
  )
}
