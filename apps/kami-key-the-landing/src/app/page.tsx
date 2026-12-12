import { FALLBACK_DOWNLOAD } from '@/app/_components/download-info'
import { DownloadsSection } from '@/app/_components/downloads-section'
import { FaqSection } from '@/app/_components/faq-section'
import { FeaturesSection } from '@/app/_components/features-section'
import { Footer } from '@/app/_components/footer'
import { HeroSection } from '@/app/_components/hero-section'
import { KeyboardDemo } from '@/app/_components/keyboard-demo'
import { Navbar } from '@/app/_components/navbar'
import { getLatestDownload } from '@/lib/github'
import { Box } from '@chakra-ui/react'
import { JsonLdScript, toJsonLdHtml } from '@letar/seo'

export const metadata = {
  alternates: { canonical: 'https://kamikeythe.letar.best/' },
}

/** JSON-LD структурированные данные для SoftwareApplication */
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'KamiKeyThe',
  description: 'Windows-утилита для ввода типографских символов через AltGr',
  url: 'https://kamikeythe.letar.best/',
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Windows 10+',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'RUB',
  },
  featureList: [
    'Типографские символы через AltGr',
    'Визуальный оверлей клавиатуры',
    'Редактор раскладок с drag-and-drop',
    'Unicode-пикер с 11 категориями',
    'Несколько профилей раскладок',
  ],
}

/**
 * Главная страница лендинга KamiKeyThe
 * Server Component — собирает все секции, подтягивает версию/размер/URL последнего релиза
 * с GitHub Releases (ISR 1ч, тот же источник, что и /changelog).
 */
export default async function HomePage() {
  const download = (await getLatestDownload()) ?? FALLBACK_DOWNLOAD

  return (
    <Box as="main" position="relative">
      <JsonLdScript html={toJsonLdHtml(jsonLd)} />
      <Navbar />
      <HeroSection download={download} />
      <FeaturesSection />
      <KeyboardDemo />
      <DownloadsSection download={download} />
      <FaqSection />
      <Footer />
    </Box>
  )
}
