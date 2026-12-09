import type { Metadata } from 'next'
import localFont from 'next/font/local'
import './site.css'

const cormorant = localFont({ src: './fonts/cormorant.woff2', variable: '--display-font', weight: '400 700' })
const golos = localFont({ src: './fonts/golos.woff2', variable: '--body-font', weight: '400 700' })

export const metadata: Metadata = {
  title: { default: 'Мера — мастерская авторской мебели', template: '%s | Мера' },
  description:
    'Мебель из дерева по индивидуальным эскизам и бережная реставрация. Портфолио столярной мастерской «Мера».',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${cormorant.variable} ${golos.variable}`}>
      <body>
        <a className="skip-link" href="#main">К содержанию</a>
        {children}
      </body>
    </html>
  )
}
