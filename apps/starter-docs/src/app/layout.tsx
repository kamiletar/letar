import type { Metadata } from 'next'
import Link from 'next/link'

import './site.css'

export const metadata: Metadata = {
  title: { default: 'Letar Starter', template: '%s | Letar Starter' },
  description: 'Letar Starter помогает создавать проекты и параллельно работать над ними с ИИ-агентами.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <a className="skip" href="#main">К содержанию</a>
        <header className="site-header">
          <div className="shell header-inner">
            <Link href="/" className="brand">
              <span className="brand-mark" aria-hidden="true">L</span>Letar Starter
            </Link>
            <nav aria-label="Основная навигация">
              <Link href="/docs">
                Документация <span aria-hidden="true">↗</span>
              </Link>
            </nav>
          </div>
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="site-footer">
          <div className="shell footer-inner">
            <Link href="/">Letar Starter</Link>
            <Link href="/docs">Документация</Link>
          </div>
        </footer>
      </body>
    </html>
  )
}
