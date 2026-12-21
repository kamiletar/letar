'use client'

import { Container, SimpleGrid, Text, VStack } from '@chakra-ui/react'
import { Pressable, StickyActionBar } from '@letar/ui'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef } from 'react'

import styles from './entry.module.css'
import { STICKY_BAR_BLEED } from './sticky-bar-bleed'

export interface MoodValue {
  /** 1 = негативная, 2 = нейтральная, 3 = позитивная */
  valence: number
  /** 1 = низкая, 2 = средняя, 3 = высокая */
  energy: number
}

interface MoodCheckInProps {
  onSubmit: (mood: MoodValue) => void
  onSkip: () => void
  onShowGuidance?: () => void
}

/** Сетка 3×3 циркумплекса Рассела: строки — энергия (высокая → низкая), столбцы — валентность (нег → поз) */
const GRID: { valence: number; energy: number; emoji: string; label: string; labelEn: string }[] = [
  { valence: 1, energy: 3, emoji: '😠', label: 'Взвинчен', labelEn: 'Agitated' },
  { valence: 2, energy: 3, emoji: '😳', label: 'Взбудоражен', labelEn: 'Excited' },
  { valence: 3, energy: 3, emoji: '🤩', label: 'Воодушевлён', labelEn: 'Elated' },
  { valence: 1, energy: 2, emoji: '😟', label: 'Тревожен', labelEn: 'Anxious' },
  { valence: 2, energy: 2, emoji: '😐', label: 'Нейтрально', labelEn: 'Neutral' },
  { valence: 3, energy: 2, emoji: '🙂', label: 'Бодро', labelEn: 'Content' },
  { valence: 1, energy: 1, emoji: '😔', label: 'Подавлен', labelEn: 'Down' },
  { valence: 2, energy: 1, emoji: '😴', label: 'Устал', labelEn: 'Tired' },
  { valence: 3, energy: 1, emoji: '😌', label: 'Спокоен', labelEn: 'Calm' },
]

/**
 * Mood check-in перед сессией (этап 5.9.2): один экран ~10 сек, сетка эмодзи 3×3
 * по циркумплексу Рассела (валентность × энергия). Не влияет на скоринг черт —
 * даёт психологу «профиль в грусти vs профиль в ресурсе» и фундамент для будущей
 * карты стабильности (Фаза 3). Мягкая механика — пропуск доступен без friction.
 */
export function MoodCheckIn({ onSubmit, onSkip, onShowGuidance }: MoodCheckInProps) {
  const isRu = useLocale() === 'ru'
  const t = useTranslations('moodCheckIn')
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  return (
    <Container maxW="xl" pt={{ base: 8, md: 14 }} pb={8}>
      <VStack gap={6} textAlign="center" pb="4">
        <VStack gap={2}>
          <h1 ref={headingRef} tabIndex={-1} className="hz-chapter">{t('title')}</h1>
          <Text fontWeight="medium">{t('optional')}</Text>
          <p className="hz-note">{t('hint')}</p>
        </VStack>

        <SimpleGrid columns={3} gap={{ base: 2, sm: 3 }} w="100%">
          {GRID.map((cell) => (
            <Pressable key={`${cell.valence}-${cell.energy}`} borderRadius="var(--hz-radius)">
              <button
                type="button"
                className={`hz-choice ${styles.mood}`}
                onClick={() => onSubmit({ valence: cell.valence, energy: cell.energy })}
              >
                <span aria-hidden="true">{cell.emoji}</span>
                {isRu ? cell.label : cell.labelEn}
              </button>
            </Pressable>
          ))}
        </SimpleGrid>
      </VStack>

      {
        /*
         * StickyActionBar, не обычная inline-кнопка — `padding-bottom` внизу Container не
         * помогает: он добавляет пространство ПОСЛЕ контента, а не поднимает то, что уже
         * отрендерено выше, поэтому на короткой странице (контент короче вьюпорта, скролла
         * нет) кнопка всё равно попадала бы в зону под fixed cookie-баннером. StickyActionBar
         * (`position: sticky; bottom: var(--letar-cookie-banner-height, 0px)`) корректно
         * приподнимается даже без скролла — sticky вычисляется по текущей позиции
         * относительно viewport, а не требует явного пользовательского скролла.
         * (archetest, safety-net.spec.ts/mood-check-in.spec.ts, 2026-07-29: клик по
         * «Пропустить» перехватывала ссылка «Подробнее в политике ПДн» из баннера).
         */
      }
      <StickyActionBar bg="var(--hz-page)" {...STICKY_BAR_BLEED} contentProps={{ justify: 'center', flexWrap: 'wrap' }}>
        {onShowGuidance && (
          <a
            className="hz-link"
            href="#quiz-guidance"
            onClick={(event) => {
              if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) { return }
              event.preventDefault()
              onShowGuidance()
            }}
          >
            {t('guidance')}
          </a>
        )}
        <button className="hz-chip" type="button" onClick={onSkip}>
          {t('skip')}
        </button>
      </StickyActionBar>
    </Container>
  )
}
