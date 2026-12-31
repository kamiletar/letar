import type { ReactNode } from 'react'
export const metadata = { title: 'Upscale 8×' }
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  )
}
