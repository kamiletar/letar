import { CopyButton } from './copy-button'

export function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <div className="code-block">
      <div className="code-bar">
        <span>{label}</span>
        <CopyButton value={code} />
      </div>
      <pre tabIndex={0}><code>{code}</code></pre>
    </div>
  )
}
