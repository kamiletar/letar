'use client'

import { type AdapterKey, DEFAULT_ADAPTER } from '@/lib/adapter-install'
import { Fragment, type ReactNode } from 'react'
import { useSkin } from './skin/skin-context'

export function QuickStartVariant({ chakra, alternatives }: {
  chakra: ReactNode
  alternatives: Record<Exclude<AdapterKey, typeof DEFAULT_ADAPTER>, ReactNode>
}) {
  const { adapter } = useSkin()
  return <Fragment key={adapter}>{adapter === DEFAULT_ADAPTER ? chakra : alternatives[adapter]}</Fragment>
}
