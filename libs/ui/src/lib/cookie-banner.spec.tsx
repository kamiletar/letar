import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createConsentConfig } from './consent-types'
import { CookieBanner } from './cookie-banner'

function renderWithProvider(ui: ReactNode) {
  return render(<ChakraProvider value={defaultSystem}>{ui}</ChakraProvider>)
}

describe('CookieBanner', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('показывается, если в localStorage ещё нет согласия', () => {
    renderWithProvider(<CookieBanner appKey="test-app" />)
    expect(screen.getByText(/Мы используем cookie/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Только необходимые' })).not.toBeInTheDocument()
  })

  it('сохраняет только обязательную категорию и восстанавливает выбор при повторном открытии', async () => {
    const user = userEvent.setup()
    const { storageKey, openSettingsEvent, consentChangeEvent } = createConsentConfig('test-app', 'v2')
    const listener = vi.fn()
    window.addEventListener(consentChangeEvent, listener, { once: true })
    const banner = (
      <CookieBanner
        appKey="test-app"
        policyVersion="v2"
        necessaryOnlyButtonText="Только необходимые"
        analyticsLabel="Аналитика"
        marketingLabel="Маркетинг"
      />
    )
    const { unmount } = renderWithProvider(banner)
    await user.click(screen.getByRole('button', { name: 'Только необходимые' }))
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null')
    expect(saved).toMatchObject({ necessary: true, analytics: false, marketing: false, version: 'v2' })
    expect(new Date(saved.acceptedAt).toISOString()).toBe(saved.acceptedAt)
    expect(listener).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ detail: saved }))
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      '/api/consent',
      expect.objectContaining({ body: JSON.stringify(saved) }),
    )
    unmount()

    renderWithProvider(banner)
    expect(screen.queryByRole('button', { name: 'Только необходимые' })).not.toBeInTheDocument()
    act(() => window.dispatchEvent(new Event(openSettingsEvent)))
    expect(screen.getByRole('checkbox', { name: 'Аналитика' })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Маркетинг' })).not.toBeChecked()
  })

  it('при клиентском монтаже не создаёт неисполняемый script', () => {
    const { container, unmount } = renderWithProvider(<CookieBanner appKey="test-app" />)
    expect(container.querySelector('script')).toBeNull()
    unmount()
    const remounted = renderWithProvider(<CookieBanner appKey="test-app" />)
    expect(remounted.container.querySelector('script')).toBeNull()
    expect(screen.getByText(/Мы используем cookie/)).toBeInTheDocument()
  })

  it('SSR сохраняет ранний скрипт и видимый баннер для нового посетителя', () => {
    const html = renderToString(
      <ChakraProvider value={defaultSystem}>
        <CookieBanner appKey="test-app" />
      </ChakraProvider>,
    )
    expect(html).toContain('<script>')
    expect(html).toContain('letar-cookie-banner-hide')
    expect(html).toContain('data-letar-cookie-banner')
    expect(html).toContain('Мы используем cookie')
  })

  it('не показывается, если согласие уже сохранено под текущей версией политики', () => {
    const { storageKey } = createConsentConfig('test-app', 'v1')
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        necessary: true,
        analytics: true,
        marketing: false,
        version: 'v1',
        acceptedAt: new Date().toISOString(),
      }),
    )
    renderWithProvider(<CookieBanner appKey="test-app" policyVersion="v1" />)
    expect(screen.queryByText(/Мы используем cookie/)).not.toBeInTheDocument()
  })

  it('показывается снова, если версия политики в localStorage устарела', () => {
    const { storageKey } = createConsentConfig('test-app', 'v1')
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        necessary: true,
        analytics: true,
        marketing: false,
        version: 'v1',
        acceptedAt: new Date().toISOString(),
      }),
    )
    renderWithProvider(<CookieBanner appKey="test-app" policyVersion="v2" />)
    expect(screen.getByText(/Мы используем cookie/)).toBeInTheDocument()
  })

  it('ссылка «Подробнее в политике ПДн» ведёт на privacyUrl', () => {
    renderWithProvider(<CookieBanner appKey="test-app" privacyUrl="/custom-privacy" />)
    const link = screen.getByRole('link', { name: 'Подробнее в политике ПДн' })
    expect(link).toHaveAttribute('href', '/custom-privacy')
  })

  it('чекбоксы скрыты по умолчанию — видны только после «Настроить»', async () => {
    const user = userEvent.setup()
    renderWithProvider(<CookieBanner appKey="test-app" />)
    expect(screen.queryByRole('checkbox', { name: /Необходимые/ })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Настроить' }))

    const necessaryCheckbox = screen.getByRole('checkbox', { name: /Необходимые/ })
    expect(necessaryCheckbox).toBeChecked()
    expect(necessaryCheckbox).toBeDisabled()
  })

  it('«Настроить» переносит фокус на чекбокс «Аналитика», а не оставляет его на body', async () => {
    // Кнопка «Настроить» размонтируется при разворачивании панели — без явного переноса
    // фокус падает на <body>, и клавиатурный/скринридер-пользователь теряет место в UI.
    const user = userEvent.setup()
    renderWithProvider(
      <CookieBanner appKey="test-app" analyticsLabel="Аналитика" marketingLabel="Маркетинг" />,
    )

    await user.click(screen.getByRole('button', { name: 'Настроить' }))

    expect(screen.getByRole('checkbox', { name: 'Аналитика' })).toHaveFocus()
  })

  it('«Принять все» сохраняет analytics и marketing = true, скрывает баннер, шлёт POST', async () => {
    const user = userEvent.setup()
    const { storageKey, consentChangeEvent } = createConsentConfig('test-app', 'v1')
    const listener = vi.fn()
    window.addEventListener(consentChangeEvent, listener)

    renderWithProvider(<CookieBanner appKey="test-app" policyVersion="v1" consentApiUrl="/api/consent" />)
    await user.click(screen.getByRole('button', { name: 'Принять все' }))

    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null')
    expect(saved).toMatchObject({ necessary: true, analytics: true, marketing: true, version: 'v1' })
    expect(screen.queryByText(/Мы используем cookie/)).not.toBeInTheDocument()
    expect(listener).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith(
      '/api/consent',
      expect.objectContaining({ method: 'POST' }),
    )

    window.removeEventListener(consentChangeEvent, listener)
  })

  it('«Сохранить выбор» пишет только отмеченные категории', async () => {
    const user = userEvent.setup()
    const { storageKey } = createConsentConfig('test-app', 'v1')

    renderWithProvider(
      <CookieBanner appKey="test-app" policyVersion="v1" analyticsLabel="Аналитика" marketingLabel="Маркетинг" />,
    )

    await user.click(screen.getByRole('button', { name: 'Настроить' }))
    await user.click(screen.getByRole('checkbox', { name: 'Аналитика' }))
    await user.click(screen.getByRole('button', { name: 'Сохранить выбор' }))

    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? 'null')
    expect(saved).toMatchObject({ necessary: true, analytics: true, marketing: false, version: 'v1' })
    expect(screen.queryByText(/Мы используем cookie/)).not.toBeInTheDocument()
  })

  it('все тексты переопределяются пропсами (контракт i18n для потребителей)', async () => {
    const user = userEvent.setup()
    renderWithProvider(
      <CookieBanner
        appKey="test-app"
        messageText="We use cookies. Necessary ones are always on."
        privacyLinkText="Read the privacy policy"
        customizeButtonText="Customize"
        acceptAllButtonText="Accept all"
        necessaryLabel="Necessary"
        necessaryHint="(session)"
        saveChoiceButtonText="Save choice"
        analyticsLabel="Analytics"
        marketingLabel="Marketing"
      />,
    )

    expect(screen.getByText(/We use cookies/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Read the privacy policy' })).toBeInTheDocument()
    expect(screen.queryByText(/Мы используем cookie/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Customize' }))
    expect(screen.getByRole('checkbox', { name: /Necessary/ })).toBeInTheDocument()
    expect(screen.getByText('(session)')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Analytics' })).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Marketing' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save choice' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Accept all' })).not.toHaveLength(0)
  })

  it('не отправляет POST при consentApiUrl=null', async () => {
    const user = userEvent.setup()
    renderWithProvider(<CookieBanner appKey="test-app" consentApiUrl={null} />)
    await user.click(screen.getByRole('button', { name: 'Принять все' }))
    expect(fetch).not.toHaveBeenCalled()
  })

  it('принял согласие → тут же открыл настройки cookie без перезагрузки страницы', async () => {
    // Раньше не работало: useEffect регистрировал слушатель openSettingsEvent только в ветке,
    // куда попадал через ранний `return` из чтения localStorage — при пустом localStorage при
    // монтировании (обычный первый визит) return срабатывал раньше addEventListener, и открыть
    // настройки сразу после «Принять все» без перезагрузки было нельзя. SSR-фикс LCP (cookie-
    // banner.tsx) убрал этот ранний return как часть переписывания эффекта — сценарий заработал
    // попутно, без отдельной задачи. Регрессионный тест на закрытую находку.
    const user = userEvent.setup()
    const { openSettingsEvent } = createConsentConfig('test-app', 'v1')

    renderWithProvider(<CookieBanner appKey="test-app" policyVersion="v1" />)
    await user.click(screen.getByRole('button', { name: 'Принять все' }))
    expect(screen.queryByText(/Мы используем cookie/)).not.toBeInTheDocument()

    await act(async () => {
      window.dispatchEvent(new Event(openSettingsEvent))
    })

    await waitFor(() => {
      expect(screen.getByText(/Мы используем cookie/)).toBeInTheDocument()
    })
  })

  it('открывается заново по событию openSettingsEvent, если согласие уже было сохранено при монтировании', async () => {
    const { storageKey, openSettingsEvent } = createConsentConfig('test-app', 'v1')
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        necessary: true,
        analytics: true,
        marketing: false,
        version: 'v1',
        acceptedAt: new Date().toISOString(),
      }),
    )

    renderWithProvider(<CookieBanner appKey="test-app" policyVersion="v1" />)
    expect(screen.queryByText(/Мы используем cookie/)).not.toBeInTheDocument()

    await act(async () => {
      window.dispatchEvent(new Event(openSettingsEvent))
    })

    await waitFor(() => {
      expect(screen.getByText(/Мы используем cookie/)).toBeInTheDocument()
    })
  })
})
