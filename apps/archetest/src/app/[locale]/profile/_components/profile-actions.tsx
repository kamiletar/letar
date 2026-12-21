'use client'

import { Link } from '@/i18n/navigation'
import { Button, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'
import { acknowledgeScoringNoticeAction } from '../../_actions/quiz.action'
import { PracticeBookmark } from '../../_components/practice-bookmark'
import { ResultCover } from '../../_components/result-cover'
import { ScoringUpdateNotice } from '../../_components/scoring-update-notice'
import type { PersonalityTypeCode } from '../../_data/personality-types'

export function CurrentPractice({ userId, hasProfile }: { userId: string; hasProfile: boolean }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const t = useTranslations('profilePage')
  return (
    <div data-horizon={hasProfile ? 'night' : 'auto'}>
      {hasProfile
        ? <ResultCover source="cumulative" headingRef={heading} />
        : (
          <div className="hz-wrap result-actions">
            <h1 id="profile-summary" className="hz-chapter" tabIndex={-1} ref={heading}>{t('title')}</h1>
          </div>
        )}
      <div className="hz-wrap">
        <PracticeBookmark inline userId={userId} returnFocus={heading} />
      </div>
    </div>
  )
}
export function ProfileActions({ notice }: { notice: readonly PersonalityTypeCode[] }) {
  const t = useTranslations('profilePage')
  const testLink = useRef<HTMLAnchorElement>(null)

  return (
    <VStack align="start" gap="4">
      {notice.length > 0 && (
        <ScoringUpdateNotice
          scales={notice}
          acknowledge={acknowledgeScoringNoticeAction}
          onConfirmed={() => testLink.current?.focus()}
        />
      )}
      <Button asChild variant="outline">
        <Link href="/test" prefetch={false} ref={testLink}>{t('test')}</Link>
      </Button>
    </VStack>
  )
}
