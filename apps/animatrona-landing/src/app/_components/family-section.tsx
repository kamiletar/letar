'use client'

import { directPlatform } from '@/lib/platform'
import type { ParsedRelease } from '@/types/release'
import Image from 'next/image'
import { type CSSProperties, useState, useSyncExternalStore } from 'react'
import { LuArrowRight, LuDownload } from 'react-icons/lu'
import styles from './family.module.css'

const products = [
  {
    id: 'desktop',
    name: 'Desktop',
    color: '#d5baff',
    title: 'Вся коллекция на компьютере',
    platforms: 'Windows · macOS · Linux',
    text:
      'Добавьте папку с аниме. Desktop подберёт обложки, разложит серии по сезонам и запомнит, где вы остановились.',
    href: '#downloads',
    action: 'Выбрать версию Desktop',
  },
  {
    id: 'player',
    name: 'Player',
    color: '#ffc275',
    title: 'Открыть папку и смотреть',
    platforms: 'Windows · Android',
    text:
      'Выберите папку с сериями, озвучкой и субтитрами на устройстве. Импорт в библиотеку и подключение к Desktop не нужны.',
    href: '/player/',
    action: 'Версии Player',
  },
  {
    id: 'mobile',
    name: 'Mobile',
    color: '#9fedc4',
    title: 'Смотреть на телефоне',
    platforms: 'Android',
    text: 'Подключитесь к домашней библиотеке Desktop или к Tracker. Для файлов на самом телефоне выберите Player.',
    status: 'Тестовая версия. Публичной загрузки пока нет.',
  },
  {
    id: 'tv',
    name: 'TV',
    color: '#ffaab3',
    title: 'Домашняя библиотека на телевизоре',
    platforms: 'Android TV',
    text: 'Запустите Desktop на компьютере в той же сети. Выбирайте аниме и управляйте просмотром с пульта.',
    status: 'Тестовая версия. Публичной загрузки пока нет.',
  },
  {
    id: 'tracker',
    name: 'Tracker',
    color: '#ffe37d',
    title: 'Найти аниме в каталоге',
    platforms: 'В браузере',
    text:
      'Ищите аниме по названию и открывайте карточки с описаниями и списком серий. Для работы с каталогом Desktop не нужен.',
    href: 'https://animatrona-tracker.letar.best',
    action: 'Открыть Tracker',
  },
  {
    id: 'ipfs-player',
    name: 'IPFS Player',
    color: '#91d5ff',
    title: 'Смотреть видео из IPFS',
    platforms: 'Windows',
    text:
      'Вставьте идентификатор папки с сериями (CID). Плеер подключится к сети IPFS как отдельный узел. Desktop не нужен.',
    status: 'Тестовая версия. Публичной загрузки пока нет.',
  },
]
const subscribe = () => () => {}
const platformSnapshot = () => directPlatform(navigator.userAgent)
const serverSnapshot = () => null

export function FamilySection({ release }: { release: ParsedRelease | null }) {
  const [active, setActive] = useState(products[0])
  const platform = useSyncExternalStore(subscribe, platformSnapshot, serverSnapshot)
  const desktop = active.id === 'desktop'
  const asset = desktop && platform ? release?.assets[platform] : null
  const icon = '/icons/' + active.id + '.svg'
  return (
    <>
      <div className={styles.choices} role="group" aria-label="Приложения Animatrona">
        {products.map((product) => (
          <button
            type="button"
            key={product.id}
            style={{ '--accent': product.color } as CSSProperties}
            aria-controls="product-info"
            aria-pressed={product.id === active.id}
            onClick={() => setActive(product)}
          >
            <Image src={'/icons/' + product.id + '.svg'} width={72} height={72} alt="" unoptimized />
            {product.name}
          </button>
        ))}
      </div>
      <div id="product-info" className={styles.panel} style={{ '--accent': active.color } as CSSProperties}>
        <div aria-live="polite" aria-atomic="true" className={styles.copy}>
          <p className={styles.platforms}>
            {active.name} <span>/</span> {active.platforms}
          </p>
          <h2>{active.title}</h2>
          <p>{active.text}</p>
          {asset
            ? (
              <div className={styles.actions}>
                <a className={styles.primary} href={asset.browser_download_url}>
                  <LuDownload aria-hidden />Скачать для {platform === 'windows' ? 'Windows' : 'Linux'}
                </a>
                <a href="#downloads">Все версии</a>
              </div>
            )
            : active.href
            ? (
              <a className={styles.primary} href={active.href}>
                {active.action}
                <LuArrowRight aria-hidden />
              </a>
            )
            : <p className={styles.status}>{active.status}</p>}
        </div>
        {desktop
          ? (
            <Image
              className={styles.preview}
              src="/screenshots/library.png"
              alt="Библиотека Desktop с обложками аниме"
              width={960}
              height={540}
              preload
              fetchPriority="high"
              sizes="(max-width: 760px) 90vw, 580px"
            />
          )
          : <Image className={styles.art} src={icon} width={218} height={218} alt="" unoptimized />}
      </div>
    </>
  )
}
