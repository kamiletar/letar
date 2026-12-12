import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { NextIntlClientProvider } from 'next-intl'
import type { ReactElement, ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import enMessages from '../../../../messages/en.json'
import ruMessages from '../../../../messages/ru.json'
import { SAFETY_NET_COPY } from '../_data/crisis-resources'
import { DISCLAIMER_SUMMARY_EN, DISCLAIMER_SUMMARY_RU } from '../_data/disclaimer'
import { CookieConsent } from './cookie-consent'
import { CookieSettingsButton } from './cookie-settings-button'
import { DisclaimerConsentCheckbox, DisclaimerSummary } from './disclaimer-consent'
import { MoodCheckIn } from './mood-check-in'
import { ProfessionalLeadForm } from './professional-lead-form'
import { DarkReassuranceNote, SafetyNetBlock } from './safety-net-block'

vi.mock('@/i18n/navigation', () => ({
  Link: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
  getPathname: ({ href, locale }: { href: string; locale: string }) => locale === 'en' ? `/en${href}` : href,
}))
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }))
vi.mock('../_actions/professional-lead.action', () => ({ submitProfessionalLeadAction: vi.fn() }))
vi.mock('@/app/_components/ui/toaster', () => ({ toaster: { create: vi.fn() } }))
// Баррель @letar/ui тянет next/*: для MoodCheckIn достаточно простых обёрток
vi.mock('@letar/ui', async () => ({
  CookieBanner: (await import('@letar/ui/cookie-banner')).CookieBanner,
  CookieSettingsButton: (await import('@letar/ui/cookie-settings-button')).CookieSettingsButton,
  Pressable: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  StickyActionBar: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))
// Форма @letar/forms вне предмета теста — только разметка полей и кнопки с их подписями
vi.mock('@/archetest-form', () => {
  const Form = ({ children }: { children: ReactNode }) => <form>{children}</form>
  Form.Field = { String: ({ label }: { label: string }) => <label>{label}</label> }
  Form.Button = { Submit: ({ children }: { children: ReactNode }) => <button type="submit">{children}</button> }
  return { ArchetestForm: Form }
})

function renderIn(locale: 'ru' | 'en', ui: ReactElement) {
  const onError = vi.fn()
  const view = render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={locale === 'ru' ? ruMessages : enMessages} onError={onError}>
        {ui}
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  return { ...view, onError }
}

const all = () => (
  <>
    <SafetyNetBlock />
    <DarkReassuranceNote />
    <DisclaimerSummary />
    <DisclaimerConsentCheckbox accepted={false} onChange={() => undefined} />
    <MoodCheckIn onSubmit={() => undefined} onSkip={() => undefined} />
    <ProfessionalLeadForm />
  </>
)

describe('компоненты без пропа isRu: локаль из next-intl', () => {
  it.each(['ru', 'en'] as const)('%s: настроение добровольно, выбор передаёт валентность и энергию', (locale) => {
    const onSubmit = vi.fn()
    const onSkip = vi.fn()
    renderIn(locale, <MoodCheckIn onSubmit={onSubmit} onSkip={onSkip} />)
    expect(screen.getByText(locale === 'ru' ? 'По желанию. Можно пропустить.' : 'Optional. You can skip this step.'))
      .toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: locale === 'ru' ? /Нейтрально/ : /Neutral/ }))
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ valence: 2, energy: 2 })
    fireEvent.click(screen.getByRole('button', { name: locale === 'ru' ? 'Пропустить' : 'Skip' }))
    expect(onSkip).toHaveBeenCalledOnce()
  })

  it.each(['ru', 'en'] as const)('%s: обе панели cookie используют язык страницы', (locale) => {
    const { container, onError } = renderIn(
      locale,
      <>
        <CookieSettingsButton />
        <CookieConsent />
      </>,
    )
    const banner = container.querySelector<HTMLElement>('[data-letar-cookie-banner]')!
    const content = within(banner)
    if (locale === 'en') {
      expect(banner.textContent).not.toMatch(/[а-яё]/i)
    }
    expect(content.getByRole('link')).toHaveAttribute('href', locale === 'ru' ? '/privacy' : '/en/privacy')
    expect(content.getByRole('button', { name: locale === 'ru' ? 'Принять все' : 'Accept all' })).toBeVisible()
    expect(content.getByRole('button', { name: locale === 'ru' ? 'Только необходимые' : 'Necessary only' }))
      .toBeVisible()
    fireEvent.click(content.getByRole('button', { name: locale === 'ru' ? 'Настроить' : 'Customize' }))
    expect(content.getAllByRole('checkbox')).toHaveLength(3)
    expect(content.getByRole('button', { name: locale === 'ru' ? 'Сохранить выбор' : 'Save choices' })).toBeVisible()
    expect(content.getByRole('checkbox', { name: locale === 'ru' ? 'Аналитика (Umami)' : 'Analytics (Umami)' }))
      .toBeVisible()
    expect(screen.getByRole('button', { name: locale === 'ru' ? 'Настройки cookie' : 'Cookie settings' })).toBeVisible()
    if (locale === 'en') {
      expect(banner.textContent).not.toMatch(/[а-яё]/i)
    }
    expect(onError).not.toHaveBeenCalled()
  })

  it('сохраняет выбор cookie при смене языка', () => {
    const key = 'archetest.consent.v1'
    const record = JSON.stringify({
      necessary: true,
      analytics: true,
      marketing: false,
      version: 'v1',
      acceptedAt: '2026-12-12T00:00:00.000Z',
    })
    localStorage.setItem(key, record)
    try {
      renderIn('ru', <CookieConsent />).unmount()
      const { container } = renderIn(
        'en',
        <>
          <CookieSettingsButton />
          <CookieConsent />
        </>,
      )
      expect(container.querySelector('[data-letar-cookie-banner]')).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: 'Cookie settings' }))
      expect(screen.getByRole('checkbox', { name: 'Analytics (Umami)' })).toBeChecked()
      expect(screen.getByRole('checkbox', { name: 'Marketing (retargeting)' })).not.toBeChecked()
      expect(localStorage.getItem(key)).toBe(record)
    } finally {
      localStorage.removeItem(key)
    }
  })

  it.each(['ru', 'en'] as const)('%s: без MISSING_MESSAGE и сырых ключей', (locale) => {
    const { onError, container } = renderIn(locale, all())
    expect(onError).not.toHaveBeenCalled()
    expect(container.textContent).not.toMatch(/(disclaimer|moodCheckIn|leadForm)\.\w/)
  })

  it('RU: данные справочников и строки messages — на русском, ссылки из t.rich', () => {
    renderIn('ru', all())
    expect(screen.getByText(SAFETY_NET_COPY.title.ru)).toBeTruthy()
    expect(screen.getByText(new RegExp(DISCLAIMER_SUMMARY_RU))).toBeTruthy()
    expect(screen.getByRole('link', { name: 'политикой конфиденциальности' }).getAttribute('href')).toBe('/privacy')
    expect(screen.getByRole('link', { name: 'политикой обработки персональных данных' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Как вы сейчас?' })).toBeTruthy()
    expect(screen.getByText('Оставить заявку')).toBeTruthy()
  })

  it('EN: то же на английском — компонент сам взял локаль', () => {
    renderIn('en', all())
    expect(screen.getByText(SAFETY_NET_COPY.title.en)).toBeTruthy()
    expect(screen.getByText(new RegExp(DISCLAIMER_SUMMARY_EN))).toBeTruthy()
    expect(screen.getByRole('link', { name: 'privacy policy' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'personal data processing policy' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'How are you feeling?' })).toBeTruthy()
    expect(screen.getByText('Submit request')).toBeTruthy()
  })
})
