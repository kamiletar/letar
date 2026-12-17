'use client'

import { Link } from '@/i18n/navigation'
import { Button, Heading, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useRef } from 'react'
import { acknowledgeScoringNoticeAction } from '../../_actions/quiz.action'
import { PracticeBookmark } from '../../_components/practice-bookmark'
import { ScoringUpdateNotice } from '../../_components/scoring-update-notice'
import type { PersonalityTypeCode } from '../../_data/personality-types'

export function CurrentPractice({ userId }: { userId: string }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const t = useTranslations('profilePage')
  return (
    <VStack align="stretch" w="full" maxW="5xl" mx="auto" gap="5">
      <Heading
        asChild
        fontFamily="Georgia, serif"
        fontWeight="normal"
        fontSize={{ base: '3xl', md: '4xl' }}
        lineHeight="1.15"
        scrollMarginTop="6rem"
      >
        <h1 id="profile-summary" tabIndex={-1} ref={heading}>{t('title')}</h1>
      </Heading>
      <PracticeBookmark inline userId={userId} returnFocus={heading} />
    </VStack>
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
