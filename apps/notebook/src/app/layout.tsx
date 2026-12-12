import { getOwner } from '@/lib/owner'
import { UmamiScript } from '@letar/analytics'
import type { Metadata } from 'next'

import { OfflineSync } from './_components/offline-sync'
import { Providers } from './_components/providers'

export const metadata: Metadata = {
  title: 'Блокнот Ками',
  description: 'Заметки с версиями, откатом, офлайн-режимом и публикацией в рубрики сайта',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const owner = await getOwner()
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>
        <Providers>
          {children}
          <OfflineSync ownerId={owner?.id} />
        </Providers>
        <UmamiScript />
      </body>
    </html>
  )
}
