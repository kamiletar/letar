import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import { NextIntlClientProvider, useLocale } from 'next-intl'
import type { ComponentProps } from 'react'
import { expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { Header } from './header'

const state = vi.hoisted(() => ({ signedIn: false, specialist: false }))
vi.mock('@/lib/auth-client', () => ({
  signInWithLetarAuth: vi.fn(),
  useSession: () => ({ data: state.signedIn ? { user: { id: 'fixture', name: 'Fixture' } } : null }),
}))
vi.mock('@/app/_hooks/use-psychologist', () => ({ useIsPsychologist: () => ({ isPsychologist: state.specialist }) }))
vi.mock('@/app/_actions/auth.actions', () => ({ logoutAction: vi.fn() }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, prefetch, ...props }: ComponentProps<'a'> & { prefetch?: boolean }) => (
    <a {...props} href={(useLocale() === 'en' ? '/en' : '') + href} data-prefetch={String(prefetch)} />
  ),
  getPathname: ({ href, locale }: { href: string; locale: string }) => (locale === 'en' ? '/en' : '') + href,
  usePathname: () => '/example',
}))
vi.mock('@letar/chakra-provider', () => ({ ColorModeButton: () => null }))
vi.mock('./cookie-settings-button', () => ({ CookieSettingsButton: () => null }))
vi.mock('./high-contrast-toggle', () => ({ HighContrastToggle: () => null }))
vi.mock('./language-switcher', () => ({ LanguageSwitcher: () => null }))
vi.mock('./mobile-drawer', () => ({ MobileDrawer: () => null }))
vi.mock('@letar/ui', () => ({
  UserMenu: ({ session, profileHref, labels, extraItems }: {
    session: object | null
    profileHref: string
    labels: { profile: string }
    extraItems: Array<{ value: string; href: string; label: string }>
  }) =>
    session && (
      <div>
        <a href={profileHref}>{labels.profile}</a>
        {extraItems.map((item) => <a key={item.value} href={item.href}>{item.label}</a>)}
      </div>
    ),
}))

it.each(
  [
    ['ru', false, false],
    ['en', true, false],
    ['en', true, true],
  ] as const,
)('%s: сохраняет локаль и ролевой доступ (%s, %s)', (locale, signedIn, specialist) => {
  state.signedIn = signedIn
  state.specialist = specialist
  const copy = locale === 'ru' ? ru : en
  const prefix = locale === 'ru' ? '' : '/en'
  const guestKey = 'archetest:guide-guest:v1:ru/session/self'
  sessionStorage.setItem(guestKey, 'Гостевой черновик')
  render(
    <ChakraProvider value={defaultSystem}>
      <NextIntlClientProvider locale={locale} messages={copy}>
        <Header />
      </NextIntlClientProvider>
    </ChakraProvider>,
  )
  expect(sessionStorage.getItem(guestKey)).toBe(signedIn ? null : 'Гостевой черновик')
  sessionStorage.removeItem(guestKey)
  for (
    const [key, path] of [['test', '/test'], ['example', '/example'], ['methodology', '/methodology'], [
      'forProfessionals',
      '/for-professionals',
    ]] as const
  ) {
    expect(screen.getByText(copy.nav[key])).toHaveAttribute('href', prefix + path)
  }
  expect(screen.getByText(copy.nav.test)).toHaveAttribute('data-prefetch', 'false')
  expect(screen.getByText(copy.nav.guide)).toHaveAttribute('href', prefix + '/guide')
  expect(screen.getByText(copy.nav.guide)).toHaveAttribute('data-prefetch', 'false')
  expect(screen.getByText(copy.nav.example)).toHaveAttribute('aria-current', 'page')
  if (signedIn) {
    for (const key of ['profile', 'history', 'settings'] as const) {
      expect(screen.getByText(copy.nav[key])).toHaveAttribute('href', prefix + '/' + key)
    }
  } else {
    expect(screen.queryByText(copy.nav.profile)).not.toBeInTheDocument()
  }
  const cabinet = screen.queryAllByText(copy.nav.cabinet)
  expect(cabinet).toHaveLength(specialist ? 1 : 0)
  if (specialist) { expect(cabinet[0]).toHaveAttribute('href', prefix + '/cabinet') }
})
