import { planningMarkdownPath, planningPrompt, planningSteps } from '../_codex-planning'

import { CopyButton } from './copy-button'

export function CodexPlanning() {
  return (
    <>
      <div className="codex-prompt">
        <CopyButton
          value={planningPrompt}
          label="Скопировать промпт для обсуждения идеи"
          className="button prompt-copy"
        />
        <details>
          <summary>Показать промпт</summary>
          <pre tabIndex={0}><code>{planningPrompt}</code></pre>
        </details>
      </div>
      {planningSteps.map(({ title, description }) => (
        <section key={title}>
          <h2>{title}</h2>
          <p>{description}</p>
        </section>
      ))}
      <p>
        <a href={planningMarkdownPath}>Открыть руководство в Markdown</a>
      </p>
    </>
  )
}
