import { DownloadsSection } from '@/app/_components/downloads-section'
import styles from '@/app/_components/family.module.css'
import { Footer } from '@/app/_components/footer'
import { Navbar } from '@/app/_components/navbar'
import { findWindowsAssets, FOLDER_PLAYER_SOURCE, getLatestRelease, parseRelease } from '@/lib/github'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'

const title = 'Player — плеер для аниме из папки'
const description =
  'Смотрите локальные серии с озвучкой и субтитрами без импорта в библиотеку. Возможности Player для Windows и Android.'
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/player/' },
  icons: { icon: '/icons/player.svg' },
  openGraph: { title, description, url: '/player/' },
  twitter: { title, description },
}

export default async function PlayerPage() {
  const data = await getLatestRelease(FOLDER_PLAYER_SOURCE)
  const release = data ? parseRelease(data) : null
  const portable = data ? findWindowsAssets(data).portable : null
  return (
    <>
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <div className={styles.player}>
          <div className={styles.wrap}>
            <Image src="/icons/player.svg" alt="" width={96} height={96} unoptimized />
            <h1>Плеер для аниме из папки</h1>
            <p className={styles.lead}>
              Откройте папку с сериями в Animatrona Player, выберите озвучку и субтитры. Подключаться к Desktop не
              нужно.
            </p>
            <div className={styles.versions}>
              <section>
                <h2>Player для Windows</h2>
                <p>
                  Положите внешние дорожки и субтитры ASS или SRT рядом с видео. Похожие имена файлов помогут плееру
                  сопоставить их с сериями.
                </p>
                <p>Для Hi10P и некоторых звуковых дорожек, например AC3 или DTS, плеер предложит скачать FFmpeg.</p>
                <div>
                  <a href="#downloads">
                    {portable || release?.assets.windows ? 'Скачать для Windows' : 'Проверить наличие сборки'}
                  </a>
                </div>
              </section>
              <section>
                <h2>Player для Android</h2>
                <p>
                  Разрешите доступ к папке с сериями на телефоне. Смотрите сохранённые файлы без подключения к
                  интернету.
                </p>
                <p>Версия для Android проходит тестирование. Ссылки на RuStore пока нет.</p>
                <div>
                  <Link href="/#family">Сравнить с Mobile и Desktop</Link>
                </div>
              </section>
            </div>
          </div>
        </div>
        <DownloadsSection player release={release} portable={portable} />
      </main>
      <Footer />
    </>
  )
}
