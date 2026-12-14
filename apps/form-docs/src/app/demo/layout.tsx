import type { ReactNode } from 'react'
import { DocumentShell } from '../document-shell'
export { metadata } from '../document-shell'

export default function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <DocumentShell lang="en">
      <div style={{ padding: '16px 16px 32px', fontFamily: 'system-ui, sans-serif' }}>{children}</div>
    </DocumentShell>
  )
}
