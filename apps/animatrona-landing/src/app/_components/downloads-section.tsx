import { ANIMATRONA_SOURCE, FOLDER_PLAYER_SOURCE, formatFileSize } from '@/lib/github'
import type { ParsedRelease, ReleaseAsset } from '@/types/release'
import { LuDownload } from 'react-icons/lu'
import styles from './family.module.css'

interface Props {
  release: ParsedRelease | null
  player?: boolean
  portable?: ReleaseAsset | null
}

/** Показываем только файлы, которые действительно приложены к релизу. */
export function DownloadsSection({ release, player, portable }: Props) {
  const source = player ? FOLDER_PLAYER_SOURCE : ANIMATRONA_SOURCE
  const name = player ? 'Player' : 'Desktop'
  const assets = release?.assets
  const files = [
    { label: 'Windows · Установщик', file: assets?.windows },
    { label: 'Windows · Без установки', file: portable },
    { label: 'macOS · Apple Silicon', file: assets?.macos.arm64 },
    { label: 'macOS · Intel', file: assets?.macos.x64 },
    { label: 'Linux · AppImage', file: assets?.linux },
  ].flatMap(({ label, file }) => file ? [{ label, file }] : [])
  const url = 'https://github.com/' + source.owner + '/' + source.repo + '/releases?q='
    + encodeURIComponent(source.tagPrefix ?? '')
  return (
    <section id="downloads" className={styles.downloads} aria-labelledby="download-heading">
      <div className={styles.wrap}>
        <h2 id="download-heading">Скачать Animatrona {name}</h2>
        {release && files.length > 0
          ? (
            <>
              <p>Версия {release.version} · {release.date}</p>
              <div className={styles.files}>
                {files.map(({ label, file }) => (
                  <a key={file.id} href={file.browser_download_url}>
                    <strong>{label}</strong>
                    <span>
                      <LuDownload aria-hidden /> Скачать · {formatFileSize(file.size)}
                    </span>
                  </a>
                ))}
              </div>
              {assets?.macos.arm64 && assets.macos.x64 && (
                <p>На Mac откройте меню Apple → «Об этом Mac». Для чипов серии M выберите Apple Silicon.</p>
              )}
            </>
          )
          : <p>Сейчас на сайте нет файлов {name} для загрузки. Проверить доступные сборки можно на GitHub.</p>}
        <div>
          <a href={url}>Релизы {name} на GitHub</a>
        </div>
      </div>
    </section>
  )
}
