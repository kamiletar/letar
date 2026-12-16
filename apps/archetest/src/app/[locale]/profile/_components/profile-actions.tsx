'use client'

import { Link } from '@/i18n/navigation'
import { Button, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'
import { acknowledgeScoringNoticeAction } from '../../_actions/quiz.action'
import { PracticeBookmark } from '../../_components/practice-bookmark'
import { ScoringUpdateNotice } from '../../_components/scoring-update-notice'
import type { PersonalityTypeCode } from '../../_data/personality-types'

export function ProfileActions({ userId, notice }: { userId: string; notice: readonly PersonalityTypeCode[] }) {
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
      <PracticeBookmark userId={userId} returnFocus={testLink} />
    </VStack>
  )
}
