'use client'
import { Button, Text } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'

export function CopyChoice({ value }: { value: string }) {
  const t = useTranslations('journey')
  const [result, setResult] = useState<'copied' | 'failed'>()
  return (
    <>
      <Button
        colorPalette="brand"
        variant="outline"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value)
            setResult('copied')
          } catch {
            setResult('failed')
          }
        }}
      >
        {t('copy')}
      </Button>
      {result && <Text role="status">{t(result)}</Text>}
    </>
  )
}
