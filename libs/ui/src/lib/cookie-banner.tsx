'use client'

import { Box, Button, Checkbox, Container, HStack, Stack, Text } from '@chakra-ui/react'
import { useIsHydrated } from '@letar/hooks/browser'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { type CookieConsentState, createConsentConfig } from './consent-types'
import { usePublishedHeight } from './use-published-height'

/**
 * CSS-переменная с текущей высотой баннера (0, если он скрыт) — читает {@link StickyActionBar},
 * чтобы приподняться над баннером, а не прятаться под ним. Оба компонента `position: fixed/sticky;
 * bottom: 0` — без координации баннер (zIndex выше) визуально и по pointer-events перекрывает
 * CTA-кнопку под собой (archetest, express/mood-check-in.spec.ts, 2026-07-28: клики по «Начать
 * экспресс»/«Пропустить» перехватывала ссылка «Подробнее в политике ПДн» из баннера).
 */
const BANNER_HEIGHT_VAR = '--letar-cookie-banner-height'

/** `id` <style> в <head>, который inline-скрипт ставит, если согласие уже принято */
const HIDE_STYLE_ID = 'letar-cookie-banner-hide'

export interface CookieBannerProps {
  /** Ключ приложения для namespace событий/localStorage, напр. 'auth-hub' */
  appKey: string
  /** URL политики конфиденциальности */
  privacyUrl?: string
  /** Версия политики — при изменении баннер показывается снова */
  policyVersion?: string
  /** URL для POST-логирования согласия в БД, null — не отправлять */
  consentApiUrl?: string | null
  /** Подпись категории аналитики */
  analyticsLabel?: string
  /** Подпись категории маркетинга */
  marketingLabel?: string
  /**
   * `zIndex` баннера — по умолчанию 1000, выше практически любого оверлея приложения. Публичной
   * части studio (REDESIGN_PLAN.md §1/§7) нужно значение ниже слоёв трубки (300–303): иначе баннер
   * рендерится поверх развёртки/гало и выпадает из «изображения на экране» целиком.
   */
  zIndex?: number | string
  /** Текст перед ссылкой на политику ПДн */
  messageText?: string
  /** Текст ссылки на политику ПДн */
  privacyLinkText?: string
  /** Подпись кнопки, открывающей гранулярные чекбоксы */
  customizeButtonText?: string
  /** Подпись кнопки принятия всех категорий */
  acceptAllButtonText?: string
  /** Если задана, показывает кнопку выбора только обязательной категории на первом уровне */
  necessaryOnlyButtonText?: string
  /** Подпись категории «Необходимые» (всегда включена, чекбокс disabled) */
  necessaryLabel?: string
  /** Уточнение под подписью «Необходимые», напр. «(сессия)» */
  necessaryHint?: string
  /** Подпись кнопки сохранения выбранных категорий в развёрнутой панели */
  saveChoiceButtonText?: string
}

export function CookieBanner({
  appKey,
  privacyUrl = '/privacy',
  policyVersion = 'v1',
  consentApiUrl = '/api/consent',
  analyticsLabel = 'Аналитика (Я.Метрика)',
  marketingLabel = 'Маркетинг (ретаргетинг)',
  zIndex = 1000,
  messageText = 'Мы используем cookie. Необходимые — всегда активны.',
  privacyLinkText = 'Подробнее в политике ПДн',
  customizeButtonText = 'Настроить',
  acceptAllButtonText = 'Принять все',
  necessaryOnlyButtonText,
  necessaryLabel = 'Необходимые',
  necessaryHint = '(сессия)',
  saveChoiceButtonText = 'Сохранить выбор',
}: CookieBannerProps) {
  // При SSR и гидратации ранний скрипт нужен; при новом клиентском монтаже он не исполнится.
  const clientMounted = useIsHydrated()
  const config = createConsentConfig(appKey, policyVersion)
  // ⚠️ По умолчанию `true`, не `false` — рендерится сразу на сервере вместе с остальным
  // контентом страницы. Раньше стартовал с `false` и переключался в `true` только внутри
  // useEffect: на content-light страницах (формы входа/регистрации) баннер оставался
  // единственным крупным элементом, появлявшимся ПОСЛЕ гидратации — Lighthouse брал его
  // текст как LCP-элемент, раздувая LCP до времени полной гидратации (7.2–8.4с вместо
  // времени первой отрисовки). Эффект ниже по-прежнему прячет баннер (`setShown(false)`),
  // если найдено валидное согласие под текущей версией политики. Вспышку у вернувшихся
  // пользователей до гидратации гасит inline-скрипт перед баннером (см. ниже) — LCP не
  // страдает. Баннер `position: fixed`, поэтому скрытие не даёт CLS.
  const [shown, setShown] = useState(true)
  // Гранулярные чекбоксы скрыты, пока пользователь явно не нажмёт «Настроить» — по умолчанию
  // баннер занимает одну строку текста + строку кнопок, а не три ряда с чекбоксами.
  const [expanded, setExpanded] = useState(false)
  const [analytics, setAnalytics] = useState(false)
  const [marketing, setMarketing] = useState(false)
  // Разворачивание панели размонтирует кнопку «Настроить» — без переноса фокуса он падает
  // на <body>, и клавиатурный/скринридер-пользователь теряет место в UI (первый настоящий
  // интерактивный чекбокс — «Аналитика», «Необходимые» перед ним disabled и нефокусируем).
  const analyticsInputRef = useRef<HTMLInputElement>(null)
  // Публикует свою высоту в CSS-переменную, пока видим — StickyActionBar (тот же bottom:0)
  // читает её, чтобы приподняться над баннером, а не спрятаться под ним по pointer-events.
  const rootRef = usePublishedHeight(BANNER_HEIGHT_VAR, shown)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(config.storageKey)
      if (raw) {
        const parsed = JSON.parse(raw) as CookieConsentState
        if (parsed.version === policyVersion) {
          // Легитимная синхронизация с внешней системой (localStorage), не производное значение:
          // значение недоступно на сервере/при первом клиентском рендере — попытка прочитать его
          // в useState-инициализаторе развела бы SSR/CSR разметку (см. комментарий выше про LCP:
          // баннер обязан сначала отрендериться `shown=true`, как на сервере). setState здесь
          // синхронизирует React с внешним хранилищем один раз после монтирования — по
          // назначению эффекта (тот же паттерн, что уже задокументирован в
          // libs/forms/src/lib/history/use-form-history.ts).
          // oxlint-disable-next-line react/set-state-in-effect
          setShown(false)
        }
      }
    } catch {
      // некорректный JSON в localStorage — считаем, что согласия нет, баннер остаётся видимым
    }

    function handleOpen() {
      const current = window.localStorage.getItem(config.storageKey)
      if (current) {
        try {
          const parsed = JSON.parse(current) as CookieConsentState
          setAnalytics(parsed.analytics)
          setMarketing(parsed.marketing)
        } catch {
          // игнорируем некорректный JSON
        }
      }
      // Снимаем правило, поставленное inline-скриптом, иначе повторно открытый баннер остался бы скрыт
      document.getElementById(HIDE_STYLE_ID)?.remove()
      setShown(true)
      setExpanded(true)
    }

    window.addEventListener(config.openSettingsEvent, handleOpen)
    return () => window.removeEventListener(config.openSettingsEvent, handleOpen)
  }, [config.storageKey, config.openSettingsEvent, policyVersion])

  useEffect(() => {
    if (expanded) {
      analyticsInputRef.current?.focus()
    }
  }, [expanded])

  function persist(categories: Pick<CookieConsentState, 'analytics' | 'marketing'>) {
    const state: CookieConsentState = {
      necessary: true,
      ...categories,
      version: policyVersion,
      acceptedAt: new Date().toISOString(),
    }
    window.localStorage.setItem(config.storageKey, JSON.stringify(state))
    window.dispatchEvent(new CustomEvent(config.consentChangeEvent, { detail: state }))
    if (consentApiUrl) {
      void fetch(consentApiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      }).catch(() => undefined)
    }
    setShown(false)
  }

  function handleSaveCustom() {
    persist({ analytics, marketing })
  }

  function handleAcceptAll() {
    setAnalytics(true)
    setMarketing(true)
    persist({ analytics: true, marketing: true })
  }

  if (!shown) {
    return null
  }

  return (
    <>
      {
        /* Прячет баннер ДО первой отрисовки, если согласие уже есть: SSR не знает про localStorage,
          а ждать эффекта гидратации — секундная вспышка у вернувшегося пользователя. Скрипт
          исполняется при разборе HTML сразу перед баннером и кладёт в <head> правило
          `[data-letar-cookie-banner]{display:none}` — оно сработает, как только баннер появится
          в DOM. ⚠️ Нельзя искать баннер через `document.currentScript.nextElementSibling`: в
          момент выполнения скрипта следующий элемент ещё не разобран, там всегда `null` (так
          работал фикс 0.25.1 — не скрывал ничего). Для новых пользователей баннер остаётся в
          серверной разметке (LCP не страдает). Эффект выше после гидратации размонтирует баннер,
          а при повторном открытии настроек снимает правило (см. handleOpen).
          Содержимое — только JSON.stringify констант конфигурации, пользовательского ввода нет. */
      }
      {/* nosemgrep: letar-dangerously-set-inner-html-unsanitized -- только константы конфигурации */}
      {!clientMounted && (
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var r=localStorage.getItem(${
              JSON.stringify(config.storageKey)
            });if(r&&JSON.parse(r).version===${
              JSON.stringify(policyVersion)
            }){var st=document.createElement('style');st.id=${
              JSON.stringify(HIDE_STYLE_ID)
            };st.textContent='[data-letar-cookie-banner]{display:none!important}';document.head.appendChild(st)}}catch(e){}`,
          }}
        />
      )}
      <Box
        ref={rootRef}
        data-letar-cookie-banner=""
        suppressHydrationWarning
        position="fixed"
        bottom={0}
        left={0}
        right={0}
        bg="bg.panel"
        borderTopWidth="1px"
        borderColor="border"
        zIndex={zIndex}
        shadow="lg"
      >
        <Container maxW="6xl" py={2}>
          <Stack gap={2}>
            <Stack direction={{ base: 'column', md: 'row' }} justify="space-between" align={{ md: 'center' }} gap={2}>
              <Text fontSize="xs" color="fg.muted">
                {messageText} {
                  /* Постоянный underline, не только по `_hover` — иначе ссылка отличается от
                  окружающего текста только цветом (WCAG 1.4.1), axe (link-in-text-block) ловит
                  это в WebKit при недостаточном контрасте brand.solid/fg.muted. */
                }
                <Box asChild color="brand.solid" textDecoration="underline" textUnderlineOffset="2px" display="inline">
                  <Link href={privacyUrl}>{privacyLinkText}</Link>
                </Box>
              </Text>

              {!expanded && (
                // На телефоне (колонка) кнопки прижаты вправо — как «Сохранить выбор»/«Принять все»
                // в развёрнутой панели ниже; на десктопе (строка) выравнивание задаёт родитель
                <HStack
                  gap={2}
                  flexShrink={0}
                  flexWrap={necessaryOnlyButtonText ? 'wrap' : undefined}
                  justify={{ base: 'flex-end', md: 'initial' }}
                >
                  {necessaryOnlyButtonText && (
                    <Button
                      size="sm"
                      variant="outline"
                      minH={{ base: '2.75rem', md: 'auto' }}
                      onClick={() => persist({ analytics: false, marketing: false })}
                    >
                      {necessaryOnlyButtonText}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    minH={{ base: '2.75rem', md: 'auto' }}
                    onClick={() => setExpanded(true)}
                  >
                    {customizeButtonText}
                  </Button>
                  <Button
                    size="sm"
                    colorPalette="brand"
                    minH={{ base: '2.75rem', md: 'auto' }}
                    onClick={handleAcceptAll}
                  >
                    {acceptAllButtonText}
                  </Button>
                </HStack>
              )}
            </Stack>

            {expanded && (
              <HStack gap={3} wrap="wrap">
                <Checkbox.Root checked disabled colorPalette="brand" size="sm">
                  <Checkbox.HiddenInput />
                  <Checkbox.Control />
                  <Checkbox.Label>
                    <Text as="span" fontSize="xs">
                      {necessaryLabel}{' '}
                      <Text as="span" fontSize="xs" color="fg.subtle">
                        {necessaryHint}
                      </Text>
                    </Text>
                  </Checkbox.Label>
                </Checkbox.Root>

                <Checkbox.Root
                  checked={analytics}
                  onCheckedChange={(e) => setAnalytics(!!e.checked)}
                  colorPalette="brand"
                  size="sm"
                  minH={{ base: '2.75rem', md: 'auto' }}
                  alignItems="center"
                >
                  <Checkbox.HiddenInput ref={analyticsInputRef} />
                  <Checkbox.Control />
                  <Checkbox.Label>
                    <Text as="span" fontSize="xs">
                      {analyticsLabel}
                    </Text>
                  </Checkbox.Label>
                </Checkbox.Root>

                <Checkbox.Root
                  checked={marketing}
                  onCheckedChange={(e) => setMarketing(!!e.checked)}
                  colorPalette="brand"
                  size="sm"
                  minH={{ base: '2.75rem', md: 'auto' }}
                  alignItems="center"
                >
                  <Checkbox.HiddenInput />
                  <Checkbox.Control />
                  <Checkbox.Label>
                    <Text as="span" fontSize="xs">
                      {marketingLabel}
                    </Text>
                  </Checkbox.Label>
                </Checkbox.Root>
              </HStack>
            )}

            {expanded && (
              <HStack gap={2} justify="flex-end">
                <Button size="sm" variant="ghost" minH={{ base: '2.75rem', md: 'auto' }} onClick={handleSaveCustom}>
                  {saveChoiceButtonText}
                </Button>
                <Button size="sm" colorPalette="brand" minH={{ base: '2.75rem', md: 'auto' }} onClick={handleAcceptAll}>
                  {acceptAllButtonText}
                </Button>
              </HStack>
            )}
          </Stack>
        </Container>
      </Box>
    </>
  )
}
