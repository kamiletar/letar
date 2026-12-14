import type { Locale } from '@/i18n/routing'
import { getSession } from '@/lib/auth'
import { localAuthReturnPath } from '@/lib/auth-return-path'
import { redirect } from 'next/navigation'
import { ReturnWithSession } from './return-with-session'

type Props = {
  params: Promise<{ locale: Locale }>
  searchParams: Promise<{ callbackUrl?: string | string[] }>
}

export default async function CompleteSignInPage({ params, searchParams }: Props) {
  const { locale } = await params
  const { callbackUrl } = await searchParams
  if (!await getSession()) {
    redirect(locale === 'en' ? '/en/sign-in' : '/sign-in')
  }
  return <ReturnWithSession callbackURL={localAuthReturnPath(callbackUrl, locale)} />
}
