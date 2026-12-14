import { codexPrompt, codexSetup } from '@/app/_quickstart'

import { CopyButton } from './copy-button'

export function CodexPrompt() {
  return (
    <div className="codex-prompt">
      <p>{codexSetup}</p>
      <CopyButton value={codexPrompt} label="Скопировать промпт для Codex" className="button prompt-copy" />
      <details>
        <summary>Показать промпт</summary>
        <pre tabIndex={0}><code>{codexPrompt}</code></pre>
      </details>
    </div>
  )
}
