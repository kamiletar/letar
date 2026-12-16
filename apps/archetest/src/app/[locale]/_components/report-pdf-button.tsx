'use client'

import { Box, Button, type ButtonProps } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { LuDownload } from 'react-icons/lu'
import { type ReportPdfReply, snapshotResultReport } from '../_lib/report-pdf-snapshot'

export function ReportPdfButton({ reportId, ...props }: Pick<ButtonProps, 'size' | 'minH'> & { reportId: string }) {
  const t = useTranslations('print')
  const cancel = useRef<(() => void) | null>(null)
  const [status, setStatus] = useState<'idle' | 'working' | 'failed'>('idle')

  useEffect(() => () => cancel.current?.(), [reportId])

  function download() {
    if (cancel.current) { return }
    const report = document.getElementById(reportId)
    if (!report?.matches('[data-result-report]')) {
      setStatus('failed')
      return
    }
    setStatus('working')
    try {
      const snapshot = snapshotResultReport(report)
      const worker = new Worker(new URL('../_lib/result-report-pdf.worker.tsx', import.meta.url))
      const short = report.dataset.reportFormat === 'brief'
      const date = new Intl.DateTimeFormat('sv-SE', { dateStyle: 'short' }).format(new Date())
      const fail = () => {
        cancel.current?.()
        setStatus('failed')
      }
      const timeout = window.setTimeout(fail, 60_000)
      cancel.current = () => {
        window.clearTimeout(timeout)
        worker.terminate()
        cancel.current = null
      }
      worker.onerror = fail
      worker.onmessageerror = fail
      worker.onmessage = ({ data }: MessageEvent<ReportPdfReply>) => {
        if ('failed' in data) {
          fail()
          return
        }
        cancel.current?.()
        const url = URL.createObjectURL(new Blob([data.bytes], { type: 'application/pdf' }))
        const link = document.createElement('a')
        link.href = url
        link.download = `archetest-${short ? 'brief-' : ''}${date}.pdf`
        document.body.append(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 30_000)
        setStatus('idle')
      }
      worker.postMessage(snapshot)
    } catch {
      cancel.current?.()
      setStatus('failed')
    }
  }

  return (
    <Box data-print-hide="">
      <Button
        variant="outline"
        {...props}
        loading={status === 'working'}
        loadingText={t('preparingPdf')}
        onClick={download}
      >
        <LuDownload />
        {t('downloadPdf')}
      </Button>
      {status === 'failed' && <Box role="alert" color="fg.error" fontSize="sm" mt="1">{t('downloadFailed')}</Box>}
    </Box>
  )
}
