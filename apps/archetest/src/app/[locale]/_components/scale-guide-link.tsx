'use client'

import { Link } from '@/i18n/navigation'
import { Box } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import type { PersonalityTypeCode } from '../_data/personality-types'
import { getArchetypePath } from '../_lib/archetype-path'

export function ScaleGuideLink({ code, title }: { code: PersonalityTypeCode; title: string }) {
  const t = useTranslations('archetypeGuide')
  return (
    <Box asChild alignItems="center" display="inline-flex" minH="44px" textDecoration="underline" fontSize="sm">
      <Link href={getArchetypePath(code)} prefetch={false} aria-label={t('openNamed', { title })}>{t('open')}</Link>
    </Box>
  )
}
