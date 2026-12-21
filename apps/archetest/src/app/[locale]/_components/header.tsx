'use client'

import { Button, HStack } from '@chakra-ui/react'
import { ColorModeButton } from '@letar/chakra-provider'
import { UserMenu } from '@letar/ui'
import { useTranslations } from 'next-intl'
import { type MouseEvent, useEffect } from 'react'

import { logoutAction } from '@/app/_actions/auth.actions'
import { Link, usePathname } from '@/i18n/navigation'
import { signInWithLetarAuth, useSession } from '@/lib/auth-client'

import { useIsPsychologist } from '@/app/_hooks/use-psychologist'

import { PUBLIC_ENTRY_LINKS, usePersonalEntryLinks } from '../_lib/entry-links'
import { clearGuestGuide } from '../_lib/guide-edits-guest'
import { CookieSettingsButton } from './cookie-settings-button'
import { HighContrastToggle } from './high-contrast-toggle'
import { LanguageSwitcher } from './language-switcher'
import { MobileDrawer } from './mobile-drawer'
import { openContactList, useContactNotices } from './use-contact-notices'

/** Пункт навигации десктопа с подсветкой текущего раздела */
function NavLink({ href, children, active, onClick }: {
  href: string
  children: string
  active: boolean
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void
}) {
  return (
    <Button
      asChild
      variant="ghost"
      className="hz-nav"
      size="sm"
      display={{ base: 'none', xl: 'inline-flex' }}
    >
      <Link
        href={href}
        onClick={onClick}
        prefetch={href === '/test' || href === '/guide' ? false : undefined}
        aria-current={active ? 'page' : undefined}
      >
        {children}
      </Link>
    </Button>
  )
}

/**
 * Шапка сайта — лого, навигация, авторизация, язык
 */
export function Header() {
  const t = useTranslations('nav')
  const common = useTranslations('common')
  const pathname = usePathname()
  const { data: session } = useSession()
  const owner = session?.user.id
  useEffect(() => {
    if (owner) { clearGuestGuide() }
  }, [owner])
  const contactNotices = useContactNotices(session?.user.id)
  const contactsLabel = contactNotices ? t('contactsWithRequests', { count: contactNotices }) : t('contacts')
  const { isPsychologist } = useIsPsychologist()

  const [profile, ...personalLinks] = usePersonalEntryLinks(Boolean(session && isPsychologist))

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  return (
    <header className="hz-header" data-horizon="night">
      <HStack className="hz-wrap" justify="space-between" flexWrap="wrap" rowGap="2">
        {/* Лого и навигация */}
        <Link className="hz-brand" href="/">{t('home')}</Link>
        <HStack asChild gap={{ base: 1, '2xl': 3 }} display={{ base: 'none', xl: 'flex' }} flexWrap="wrap">
          <nav>
            {PUBLIC_ENTRY_LINKS.map(({ href, label }) => (
              <NavLink key={href} href={href} active={isActive(href)}>{t(label)}</NavLink>
            ))}
            {session && (
              <NavLink
                href="/together#contacts"
                active={isActive('/together')}
                onClick={(event) => openContactList(event, isActive('/together'))}
              >
                {contactsLabel}
              </NavLink>
            )}
          </nav>
        </HStack>

        {/* Десктоп: язык + авторизация */}
        <HStack gap={{ base: 1, '2xl': 2 }} display={{ base: 'none', xl: 'flex' }} flexWrap="wrap">
          <CookieSettingsButton />
          <LanguageSwitcher />
          <HighContrastToggle />
          <ColorModeButton aria-label={t('toggleTheme')} title={t('toggleTheme')} />
          <UserMenu
            session={session?.user ?? null}
            onSignIn={() => signInWithLetarAuth()}
            onSignOut={logoutAction}
            profileHref={profile?.href}
            labels={{ profile: t('profile'), signIn: common('signIn'), signOut: common('signOut') }}
            extraItems={personalLinks}
          />
        </HStack>

        {
          /* Мобильный: тема + гамбургер-меню. Раньше здесь стояла кнопка контраста с иконкой ◐ —
                её принимали за переключатель темы («темы не различаются», аудит 2026-09-24).
                Контраст теперь — подписанный переключатель в меню */
        }
        <HStack gap={1} display={{ base: 'flex', xl: 'none' }}>
          <ColorModeButton aria-label={t('toggleTheme')} boxSize="11" minW="11" minH="11" />
          <MobileDrawer contactNotices={contactNotices} />
        </HStack>
      </HStack>
    </header>
  )
}
