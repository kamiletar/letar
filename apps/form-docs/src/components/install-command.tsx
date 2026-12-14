'use client'

import { trackDocsAction } from '@/components/docs-analytics'

import { type AdapterKey, DEFAULT_ADAPTER } from '@/lib/adapter-install'
import { formatInstallCommand, PACKAGE_MANAGERS, type PackageManager } from '@/lib/install-command'
import { useRef, useState } from 'react'
import styles from './install-command.module.css'

const labels = {
  ru: {
    packageManager: 'Менеджер пакетов',
    copy: 'Копировать команду',
    copied: 'Команда скопирована',
    denied: 'Скопируйте выделенную команду вручную.',
  },
  en: {
    packageManager: 'Package manager',
    copy: 'Copy command',
    copied: 'Command copied',
    denied: 'Copy the selected command manually.',
  },
}

type InstallCommandProps = {
  adapter?: AdapterKey
  locale: keyof typeof labels
}

export function InstallCommand({ adapter = DEFAULT_ADAPTER, locale }: InstallCommandProps) {
  const [manager, setManager] = useState<PackageManager>('npm')
  const [feedback, setFeedback] = useState<{ command: string; outcome: 'copied' | 'denied' } | null>(null)
  const commandRef = useRef<HTMLElement>(null)
  const command = formatInstallCommand(adapter, manager)
  const text = labels[locale]

  async function copyCommand() {
    setFeedback(null)
    try {
      await navigator.clipboard.writeText(command)
      trackDocsAction('docs-copy', adapter, manager)
      setFeedback({ command, outcome: 'copied' })
    } catch {
      const code = commandRef.current
      const selection = window.getSelection()
      if (code?.textContent === command && selection) {
        const range = document.createRange()
        range.selectNodeContents(code)
        selection.removeAllRanges()
        selection.addRange(range)
      }
      setFeedback({ command, outcome: 'denied' })
    }
  }

  return (
    <div className={styles.installCommand}>
      <div className={styles.controls}>
        <label className={styles.label}>
          {text.packageManager}
          <select
            value={manager}
            onChange={(event) => {
              const next = PACKAGE_MANAGERS.find((option) => option === event.target.value)
              if (next) { setManager(next) }
              setFeedback(null)
            }}
          >
            {PACKAGE_MANAGERS.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <button type="button" onClick={copyCommand}>{text.copy}</button>
      </div>
      <pre className={styles.command}><code ref={commandRef}>{command}</code></pre>
      <div aria-live="polite">{feedback?.command === command ? text[feedback.outcome] : null}</div>
    </div>
  )
}
