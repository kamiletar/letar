import { Provider } from '@/app/_components/ui/provider'
import { UmamiScript } from '@letar/analytics'
import { AnalyticsGate, CookieBanner } from '@letar/ui'
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'

// Шрифт лежит файлом, а не тянется `next/font/google` — см. src/app/fonts/README.md
const jetbrainsMono = localFont({
  src: './fonts/JetBrainsMono-cyrillic-latin.woff2',
  weight: '400 700',
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://kamikeythe.letar.best'),
  title: {
    template: '%s | KamiKeyThe',
    default: 'KamiKeyThe — типографская раскладка для Windows',
  },
  description:
    'Скачайте KamiKeyThe для Windows 10 и новее. Вводите длинное тире, кавычки-ёлочки и стрелки через AltGr без переключения раскладки. Бесплатно.',
  authors: [{ name: 'Letar' }],
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  openGraph: {
    title: 'KamiKeyThe',
    description: 'Типографские символы одной клавишей',
    url: 'https://kamikeythe.letar.best/',
    siteName: 'KamiKeyThe',
    locale: 'ru_RU',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KamiKeyThe',
    description: 'Типографские символы одной клавишей',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#39ff14',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning className={jetbrainsMono.variable}>
      <body>
        <Provider>
          {children}
          <CookieBanner appKey="kami-key-the-landing" consentApiUrl={null} />
        </Provider>
        <AnalyticsGate appKey="kami-key-the-landing">
          <UmamiScript />
        </AnalyticsGate>
      </body>
    </html>
  )
}
