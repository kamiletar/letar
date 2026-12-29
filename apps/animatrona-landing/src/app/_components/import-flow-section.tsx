'use client'
import Image from 'next/image'
import { useState } from 'react'
import styles from './family.module.css'
interface ImportStep {
  image: string
  title: string
  description: string
}

const IMPORT_STEPS: ImportStep[] = [
  {
    image: '/screenshots/import1.png',
    title: 'Выбор папки',
    description: 'Выберите папку с аниме или перетащите её в окно приложения',
  },
  {
    image: '/screenshots/import2.png',
    title: 'Поиск на Shikimori',
    description: 'Автоматический поиск метаданных: постеры, описания, жанры',
  },
  {
    image: '/screenshots/import3.png',
    title: 'Сканирование файлов',
    description: 'Распознавание эпизодов, аудиодорожек и субтитров',
  },
  {
    image: '/screenshots/import4.png',
    title: 'Источник субтитров',
    description: 'Если субтитры взяты из другой версии, укажите её для синхронизации',
  },
  {
    image: '/screenshots/import5.png',
    title: 'Калибровка',
    description: 'Точная синхронизация аудио и субтитров с видео',
  },
  {
    image: '/screenshots/import6.png',
    title: 'Предпросмотр',
    description: 'Финальная проверка настроек и добавление в очередь',
  },
]

export function ImportFlowSection() {
  const [index, setIndex] = useState(0)
  const step = IMPORT_STEPS[index]
  return (
    <section id="import-flow" className={styles.guide}>
      <h2>Как добавить аниме в Desktop</h2>
      <div role="group" aria-label="Шаги импорта">
        {IMPORT_STEPS.map(({ title }, i) => (
          <button
            type="button"
            key={title}
            aria-label={'Шаг ' + (i + 1) + '. ' + title}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h3>{step.title}</h3>
        <p>{step.description}</p>
      </div>
      <Image
        src={step.image}
        width={920}
        height={640}
        alt={'Окно импорта. ' + step.title}
        sizes="(max-width:980px) 92vw,920px"
      />
    </section>
  )
}
