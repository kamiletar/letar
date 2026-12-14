import type { ReactNode } from 'react'
import { DocumentShell } from '../document-shell'
export { metadata } from '../document-shell'

export default function RedirectLayout({ children }: { children: ReactNode }) {
  return <DocumentShell lang="en">{children}</DocumentShell>
}
