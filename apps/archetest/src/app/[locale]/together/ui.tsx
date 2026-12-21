'use client'
import { Link } from '@/i18n/navigation'
import { Button, type ButtonProps, VStack } from '@chakra-ui/react'
import { useLocale } from 'next-intl'
import type { ReactNode } from 'react'

export function useCopy() {
  const lang = useLocale()
  const tr = (ru: string, en: string) => lang === 'ru' ? ru : en
  const date = (value: number) => new Date(value).toLocaleString(lang, { dateStyle: 'medium', timeStyle: 'short' })
  return { tr, lang, date }
}

export function Choice({ variant, ...props }: ButtonProps) {
  return (
    <Button
      unstyled
      className={variant === 'solid' ? 'hz-button' : variant === 'plain' ? 'hz-link' : 'hz-chip'}
      {...props}
    />
  )
}

export function Title({ children, level = 2 }: { children: ReactNode; level?: 2 | 3 }) {
  const Tag = level === 2 ? 'h2' : 'h3'
  return <Tag className="hz-title">{children}</Tag>
}

export function Hero({ compact = false, description }: { compact?: boolean; description?: string }) {
  const { tr } = useCopy()
  const label = tr('Как нам вместе', 'Better together')
  return (
    <VStack className={compact ? 'hz-panel' : undefined} align="start" w="full" gap="3" data-print-hide="">
      {compact ? <Title level={3}>{label}</Title> : <h1 className="hz-chapter">{label}</h1>}
      <p className={compact ? 'hz-copy' : 'hz-lead'}>
        {description ?? tr(
          'Два профиля на одном радаре, триады и советы для каждого.',
          'Two profiles on one radar, triads and practical advice for each of you.',
        )}
      </p>
      {compact && <Link href="/together" className="hz-button">{tr('Сравнить профили', 'Compare profiles')}</Link>}
    </VStack>
  )
}
