'use client'

import { toaster } from '@/app/_components/ui/toaster'
import { Button, type ButtonProps, Icon } from '@chakra-ui/react'
import { useShare } from '@letar/ui'
import { useTranslations } from 'next-intl'
import { useCallback } from 'react'
import { LuShare2 } from 'react-icons/lu'

interface ShareResultButtonProps extends Omit<ButtonProps, 'onClick'> {
  /** Текст, сопровождающий ссылку при шеринге */
  shareText: string
  /** Публичный абсолютный адрес на момент нажатия. */
  getUrl: () => string
}

/**
 * Приглашение пройти тест через системный диалог или копирование публичной ссылки.
 */
export function ShareResultButton({ shareText, getUrl, children, ...props }: ShareResultButtonProps) {
  const t = useTranslations('common.share')
  const { share } = useShare()

  const handleShare = useCallback(async () => {
    try {
      const url = getUrl()
      const outcome = await share({ title: 'Archetest', text: shareText, url }, url)
      if (outcome === 'copied') {
        toaster.success({ title: t('copied') })
      }
    } catch {
      toaster.error({ title: t('error') })
    }
  }, [shareText, getUrl, t, share])

  return (
    <Button variant="outline" onClick={handleShare} {...props}>
      <Icon>
        <LuShare2 />
      </Icon>
      {children ?? t('cta')}
    </Button>
  )
}
