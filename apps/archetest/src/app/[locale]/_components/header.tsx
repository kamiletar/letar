'use client'

import { Box, Button, Container, Heading, HStack } from '@chakra-ui/react'
import { ColorModeButton } from '@letar/chakra-provider'
import { UserMenu } from '@letar/ui'
import { useTranslations } from 'next-intl'
import type { MouseEvent } from 'react'

import { logoutAction } from '@/app/_actions/auth.actions'
import { Link, usePathname } from '@/i18n/navigation'
import { signInWithLetarAuth, useSession } from '@/lib/auth-client'

import { useIsPsychologist } from '@/app/_hooks/use-psychologist'

import { PUBLIC_ENTRY_LINKS, usePersonalEntryLinks } from '../_lib/entry-links'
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
      size="sm"
      display={{ base: 'none', xl: 'inline-flex' }}
      color={active ? 'brand.fg' : undefined}
      bg={active ? 'brand.subtle' : undefined}
    >
      <Link
        href={href}
        onClick={onClick}
        prefetch={href === '/test' ? false : undefined}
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
  const contactNotices = useContactNotices(session?.user.id)
  const contactsLabel = contactNotices ? t('contactsWithRequests', { count: contactNotices }) : t('contacts')
  const { isPsychologist } = useIsPsychologist()

  const [profile, ...personalLinks] = usePersonalEntryLinks(Boolean(session && isPsychologist))

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  return (
    <Box asChild borderBottomWidth="1px" borderColor="border" bg="bg">
      <header>
        <Container maxW="7xl" py={{ base: 2, md: 3 }}>
          <HStack justify="space-between" flexWrap="wrap" rowGap="2">
            {/* Лого и навигация */}
            <HStack asChild gap={{ base: 2, xl: 3 }} flexWrap="wrap">
              <nav>
                <Heading size="md" asChild>
                  <Link href="/">{t('home')}</Link>
                </Heading>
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
            <HStack gap={3} display={{ base: 'none', xl: 'flex' }} flexWrap="wrap">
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
        </Container>
      </header>
    </Box>
  )
}
