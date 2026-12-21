import { Link } from '@/i18n/navigation'
import { getSession } from '@/lib/auth'
import { Button, Container, Heading, Text, VStack } from '@chakra-ui/react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { redirect } from 'next/navigation'
import { getQuizProgressAction, type QuizProgress } from '../_actions/quiz.action'
import { getResultHistoryAction } from '../_actions/result-history.action'
import { CumulativeProfile } from '../_components/cumulative-profile'
import { CurrentPractice, ProfileActions } from './_components/profile-actions'
import { ProfileChangeSummary } from './_components/profile-change-summary'

export const metadata: Metadata = { robots: { index: false, follow: false } }

export default async function ProfilePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const localPath = locale === 'en' ? '/en/profile' : '/profile'
  const login = '/sign-in?callbackURL=' + encodeURIComponent(localPath)
  const session = await getSession()
  if (!session?.user.id) { redirect(login) }

  const t = await getTranslations({ locale, namespace: 'profilePage' })
  let progress: QuizProgress | null
  try {
    progress = await getQuizProgressAction(true)
  } catch {
    return (
      <Container maxW="6xl" py="8">
        <VStack align="start" gap="4">
          <Heading asChild>
            <h1>{t('title')}</h1>
          </Heading>
          <Text role="status">{t('unavailable')}</Text>
          <Button asChild variant="outline">
            <a href={localPath}>{t('retry')}</a>
          </Button>
        </VStack>
      </Container>
    )
  }
  if (!progress) { redirect(login) }
  const history = progress.cumulativeScores && progress.sessionsCount >= 2
    ? await getResultHistoryAction().catch(() => null)
    : null

  return (
    <div className="result-page" key={session.user.id}>
      {progress.cumulativeScores || progress.averagedScores
        ? (
          <CumulativeProfile
            progress={progress}
            userId={session.user.id}
            cover={<CurrentPractice userId={session.user.id} hasProfile name={session.user.name} />}
          >
            {progress.cumulativeScores && (
              <ProfileChangeSummary
                current={progress.cumulativeScores}
                snapshots={history?.snapshots.filter(({ profile }) => profile !== null).slice(-2) ?? []}
              />
            )}
            {progress.availableCount > 0 && (
              <Button asChild colorPalette="brand" h="auto" minH="44px" py="2" whiteSpace="normal">
                <Link href="/test" prefetch={false}>{t('explore')}</Link>
              </Button>
            )}
          </CumulativeProfile>
        )
        : (
          <>
            <CurrentPractice userId={session.user.id} hasProfile={false} />
            <p className="hz-wrap">{t('empty')}</p>
          </>
        )}
      <div className="hz-wrap result-actions">
        <ProfileActions notice={progress.scoringNotice ?? []} />
      </div>
    </div>
  )
}
