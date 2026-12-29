import { SkipLink } from '@/app/_components/skip-link'
import { Provider } from '@/app/_components/ui/provider'
import { UmamiScript } from '@letar/analytics'
import { AnalyticsGate, CookieBanner } from '@letar/ui'
import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://animatrona.letar.best'),
  title: {
    template: '%s | Animatrona',
    default: 'Animatrona — Приложения для просмотра аниме',
  },
  description:
    'Выберите приложение для аниме. Откройте папку с сериями, соберите библиотеку на компьютере или смотрите на телефоне и телевизоре.',
  keywords: [
    'аниме',
    'транскодирование',
    'AV1',
    'HEVC',
    'NVENC',
    'библиотека',
    'Shikimori',
    'anime',
    'video',
    'encoder',
  ],
  authors: [{ name: 'Letar' }],
  alternates: {
    canonical: 'https://animatrona.letar.best',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  openGraph: {
    title: 'Animatrona',
    description: 'Приложения для просмотра аниме',
    url: 'https://animatrona.letar.best',
    siteName: 'Animatrona',
    locale: 'ru_RU',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Animatrona',
    description: 'Приложения для просмотра аниме',
  },
}

/** JSON-LD структурированные данные для SoftwareApplication */
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Animatrona Desktop',
  description: 'Библиотека аниме с GPU-транскодированием',
  url: 'https://animatrona.letar.best',
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'Windows, macOS, Linux',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'RUB',
  },
  downloadUrl: 'https://animatrona.letar.best/#downloads',
  featureList: [
    'GPU-ускоренное кодирование AV1/HEVC',
    'Автоматический подбор качества VMAF',
    'Импорт метаданных с Shikimori',
    'Поддержка ASS субтитров',
  ],
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#8b3dff',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>
        <script type="application/ld+json">{JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
        <SkipLink />
        <Provider>
          {children}
          <CookieBanner appKey="animatrona-landing" consentApiUrl={null} />
        </Provider>
        <AnalyticsGate appKey="animatrona-landing">
          <UmamiScript />
        </AnalyticsGate>
      </body>
    </html>
  )
}
