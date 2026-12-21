'use client'

import { Box, HStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { type ComponentProps, useId, useState } from 'react'
import { PrintButton } from './print-button'
import { ReportPdfButton } from './report-pdf-button'
import { ResultReport } from './result-report'

export function ReportPrintControls(props: Omit<ComponentProps<typeof ResultReport>, 'format'>) {
  const t = useTranslations('print')
  const name = useId()
  const [format, setFormat] = useState<'full' | 'brief'>('full')

  return (
    <>
      <HStack w="full" gap="3" flexWrap="wrap" data-print-hide="">
        <fieldset>
          <Box asChild fontSize="sm" fontWeight="semibold">
            <legend>{t('format')}</legend>
          </Box>
          <HStack gap="3" flexWrap="wrap">
            {(['full', 'brief'] as const).map((value) => (
              <Box asChild key={value} display="inline-flex" alignItems="center" gap="2" minH="44px" cursor="pointer">
                <label>
                  <Box asChild accentColor="brand.solid">
                    <input
                      type="radio"
                      name={name}
                      checked={format === value}
                      onChange={() =>
                        setFormat(value)}
                    />
                  </Box>
                  {t(value)}
                </label>
              </Box>
            ))}
          </HStack>
        </fieldset>
        <ReportPdfButton reportId={props.id} minH="44px" />
        <PrintButton reportId={props.id} minH="44px" />
      </HStack>
      <ResultReport {...props} format={format} />
    </>
  )
}
