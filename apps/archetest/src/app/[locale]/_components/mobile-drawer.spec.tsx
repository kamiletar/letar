import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { NextIntlClientProvider, useLocale } from 'next-intl'
import type { ComponentProps } from 'react'
import { expect, it, vi } from 'vitest'
import en from '../../../../messages/en.json'
import ru from '../../../../messages/ru.json'
import { MobileDrawer } from './mobile-drawer'

const state = vi.hoisted(() => ({ owner: false, specialist: false }))
vi.mock('@/lib/auth-client', () => ({
  signInWithLetarAuth: vi.fn(),
  useSession: () => ({ data: state.owner ? { user: { id: 'fixture' } } : null, isPending: false }),
}))
vi.mock('@/app/_actions/auth.actions', () => ({ logoutAction: vi.fn() }))
vi.mock('@/app/_hooks/use-psychologist', () => ({ useIsPsychologist: () => ({ isPsychologist: state.specialist }) }))
vi.mock('@/app/_hooks/use-high-contrast', () => ({ useHighContrast: () => ({ enabled: false, toggle: vi.fn() }) }))
vi.mock('./language-switcher', () => ({ LanguageSwitcher: () => null }))
vi.mock('@letar/chakra-provider', () => ({ ColorModeSelect: () => null }))
vi.mock('@/i18n/navigation', () => ({
  Link: ({ href, prefetch, onClick, ...props }: ComponentProps<'a'> & { prefetch?: boolean }) => (
    <a
      {...props}
      href={(useLocale() === 'en' ? '/en' : '') + href}
      data-prefetch={String(prefetch)}
      onClick={(event) => {
        event.preventDefault()
        onClick?.(event)
      }}
    />
  ),
  getPathname: ({ href, locale }: { href: string; locale: string }) => (locale === 'en' ? '/en' : '') + href,
  usePathname: () => '/methodology',
}))
vi.mock('@letar/ui', () => ({
  createConsentConfig: () => ({ openSettingsEvent: 'fixture-cookie-event' }),
  Pressable: ({ children }: ComponentProps<'div'>) => <div>{children}</div>,
  MobileAuthSection: ({ session, extraItems }: {
    session: object | null
    extraItems: Array<{ value: string; href: string; label: string }>
  }) =>
    session && (
      <div data-testid="account-section">
        {extraItems.map((item) => <a key={item.value} href={item.href}>{item.label}</a>)}
      </div>
    ),
}))

it.each([['ru', true, false], ['en', true, true], ['en', false, false]] as const)(
  '%s: локализует мобильное меню, сохраняет порядок и закрывает после перехода',
  async (locale, owner, specialist) => {
    state.owner = owner
    state.specialist = specialist
    const copy = locale === 'ru' ? ru : en
    const prefix = locale === 'ru' ? '' : '/en'
    render(
      <ChakraProvider value={defaultSystem}>
        <NextIntlClientProvider locale={locale} messages={copy}>
          <MobileDrawer contactNotices={1} />
        </NextIntlClientProvider>
      </ChakraProvider>,
    )
    fireEvent.click(screen.getByRole('button', { name: copy.nav.menu }))
    const dialog = await screen.findByRole('dialog')
    const navigation = within(dialog).getByRole('navigation', { name: copy.nav.menu })
    expect(within(navigation).getAllByRole('link').map((link) => link.textContent)).toEqual([
      copy.nav.test,
      copy.nav.guide,
      copy.nav.example,
      copy.nav.methodology,
      copy.nav.forProfessionals,
    ])
    expect(within(navigation).getByRole('link', { name: copy.nav.methodology })).toHaveAttribute('aria-current', 'page')
    const contactsLabel = copy.nav.contactsWithRequests.replace('{count}', '1')
    expect(within(navigation).queryByRole('link', { name: contactsLabel })).not.toBeInTheDocument()
    if (owner) {
      const account = within(dialog).getByTestId('account-section')
      expect(within(account).getByRole('link', { name: contactsLabel }))
        .toHaveAttribute('href', prefix + '/together#contacts')
      expect(within(dialog).getByRole('link', { name: copy.nav.profile })).toHaveAttribute('href', prefix + '/profile')
      expect(within(dialog).getByRole('link', { name: copy.nav.history })).toHaveAttribute('href', prefix + '/history')
      expect(within(dialog).getByRole('link', { name: copy.nav.settings })).toHaveAttribute(
        'href',
        prefix + '/settings',
      )
    } else {
      expect(within(dialog).queryByRole('link', { name: contactsLabel })).not.toBeInTheDocument()
    }
    expect(within(dialog).queryAllByRole('link', { name: copy.nav.cabinet })).toHaveLength(specialist ? 1 : 0)
    const testLink = within(navigation).getByRole('link', { name: copy.nav.test })
    const guideLink = within(navigation).getByRole('link', { name: copy.nav.guide })
    expect(guideLink).toHaveAttribute('href', prefix + '/guide')
    expect(guideLink).toHaveAttribute('data-prefetch', 'false')
    expect(testLink).toHaveAttribute('data-prefetch', 'false')
    fireEvent.click(testLink)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  },
)
