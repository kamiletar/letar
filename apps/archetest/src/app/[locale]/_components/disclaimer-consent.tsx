'use client'

import { Link } from '@/i18n/navigation'
import { Box, Checkbox, Dialog, Link as ChakraLink, Portal, Text } from '@chakra-ui/react'
import { useLocale, useTranslations } from 'next-intl'
import { DISCLAIMER_EN, DISCLAIMER_RU, DISCLAIMER_SUMMARY_EN, DISCLAIMER_SUMMARY_RU } from '../_data/disclaimer'

/**
 * Короткая сводка дисклеймера (этап 5.6.3, UX-фикс 2026-07-29) + ссылка «Подробнее»,
 * открывающая диалог с полным текстом. Раньше полный 4-абзацный текст показывался
 * инлайн перед чекбоксом — пользователь должен был долистать до самого низа, чтобы
 * увидеть чекбокс (замечание Kami: «чекбокс за пределами экрана и непонятно, что
 * делать»). Полный текст никуда не делся — просто не блокирует экран по умолчанию.
 */
export function DisclaimerSummary() {
  const isRu = useLocale() === 'ru'
  const t = useTranslations('disclaimer')

  return (
    <Box w="100%" maxW="var(--hz-measure)" textAlign="start">
      <p className="hz-note">{isRu ? DISCLAIMER_SUMMARY_RU : DISCLAIMER_SUMMARY_EN}</p>
      <Dialog.Root size="md">
        <Dialog.Trigger asChild>
          <button type="button" className="hz-link">{t('learnMore')}</button>
        </Dialog.Trigger>
        <Portal>
          <Dialog.Backdrop />
          <Dialog.Positioner>
            <Dialog.Content data-horizon="auto">
              <Dialog.Header>
                <Dialog.Title className="hz-title">{t('informedConsent')}</Dialog.Title>
              </Dialog.Header>
              <Dialog.Body>
                <Text fontSize="sm" color="fg.muted" whiteSpace="pre-line">
                  {isRu ? DISCLAIMER_RU : DISCLAIMER_EN}
                </Text>
              </Dialog.Body>
              <Dialog.Footer>
                <Dialog.CloseTrigger asChild position="static">
                  <button type="button" className="hz-button">{t('close')}</button>
                </Dialog.CloseTrigger>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Positioner>
        </Portal>
      </Dialog.Root>
    </Box>
  )
}

interface DisclaimerConsentCheckboxProps {
  /** Согласие проставлено */
  accepted: boolean
  /** Колбэк смены состояния чекбокса */
  onChange: (accepted: boolean) => void
}

/**
 * Чекбокс согласия (этап 5.6.3, UX-фикс 2026-07-29) — живёт внутри липкой панели
 * рядом с CTA (по образцу `CookieBanner`), а не в конце прокручиваемого текста.
 * Чекбокс всегда на экране вместе с кнопкой, которую он разблокирует — связь
 * «отметил → кнопка включилась» видна без скролла. `size="lg"` — увеличенный
 * тач-таргет (WCAG 2.5.5), см. техдолг «низкая заметность чекбокса» в PLAN.md.
 */
export function DisclaimerConsentCheckbox({ accepted, onChange }: DisclaimerConsentCheckboxProps) {
  const t = useTranslations('disclaimer')

  return (
    <Checkbox.Root
      checked={accepted}
      onCheckedChange={(e) => onChange(!!e.checked)}
      size="lg"
      minH="var(--hz-target)"
      colorPalette="brand"
    >
      <Checkbox.HiddenInput />
      <Checkbox.Control data-testid="disclaimer-consent-checkbox" />
      <Checkbox.Label fontSize="sm" textAlign="left">
        {t.rich('consent', {
          link: (chunks) => (
            <ChakraLink asChild color="var(--hz-self)" textDecoration="underline">
              <Link href="/privacy" target="_blank" rel="noopener noreferrer">
                {chunks}
              </Link>
            </ChakraLink>
          ),
        })}
      </Checkbox.Label>
    </Checkbox.Root>
  )
}
