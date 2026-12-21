import { Providers } from '@/app/_components/providers'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body data-horizon="auto">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
