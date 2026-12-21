'use client'
import { horizonInk } from '@/theme/horizon/graphics'
import { Box, Button, Grid, Text, VStack } from '@chakra-ui/react'
import { useTranslations } from 'next-intl'
import { useCallback, useState } from 'react'
import type { Reading } from '../_data/character-readings'
import type { PersonalityTypeCode } from '../_data/personality-types'

// Рисуем открытку локально. Сохраняется ровно тот холст, который виден в предпросмотре.
const symbols: Partial<Record<PersonalityTypeCode, string>> = {
  PAR: 'M0 -72 L58 -45 V-8 Q58 38 0 71 Q-58 38 -58 -8 V-45 Z M-27 -5 L-7 16 L26 -21',
  SZD: 'M-72 -4 L0 -64 L72 -4 M-52 -18 V52 H52 V-18 M-16 52 V4 H16 V52',
  SZT: 'M0 -70 Q0 0 64 0 Q0 0 0 70 Q0 0 -64 0 Q0 0 0 -70 M46 -70 v30 M31 -55 h30',
  ANT: 'M-40 65 V-61 Q-8 -80 17 -58 Q40 -42 66 -60 V9 Q36 30 9 9 Q-11 -9 -40 11',
  BOR: 'M-72 -24 Q-36 -62 0 -24 T72 -24 M-72 8 Q-36 -30 0 8 T72 8 M-72 40 Q-36 2 0 40 T72 40',
  HIS:
    'M-33 0 A33 33 0 1 0 33 0 A33 33 0 1 0 -33 0 M0 -72 V-49 M0 49 V72 M-72 0 H-49 M49 0 H72 M-50 -50 L-35 -35 M35 35 L50 50 M-50 50 L-35 35 M35 -35 L50 -50',
  NAR: 'M-80 47 L-12 -58 L49 47 Z M20 -3 L43 -34 L84 47 H49 M-41 -12 L-21 -5 L-4 -19 L13 -14',
  AVD: 'M-43 44 Q-93 -47 64 -63 Q63 83 -43 44 Z M-65 67 L25 -25',
  DEP: 'M0 71 V-15 M0 44 Q-70 40 -65 -25 Q0 -20 0 44 M0 5 Q0 -60 66 -63 Q66 -2 0 5',
  OBC: 'M-65 0 A65 65 0 1 0 65 0 A65 65 0 1 0 -65 0 M0 -39 V0 L30 18',
}
function paint(
  ctx: CanvasRenderingContext2D,
  code: PersonalityTypeCode,
  title: string,
  words: string[],
  motto: string,
) {
  ctx.fillStyle = horizonInk.paper
  ctx.fillRect(0, 0, 1000, 1200)
  ctx.save()
  ctx.translate(500, 227)
  ctx.lineWidth = 2
  for (let i = 0; i < 24; i++) {
    ctx.rotate(Math.PI / 12)
    ctx.strokeStyle = i % 2 ? horizonInk.star : horizonInk.orbit
    ctx.beginPath()
    ctx.ellipse(0, -105, 36, 78, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.fillStyle = horizonInk.ink
  ctx.beginPath()
  ctx.arc(0, 0, 102, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = horizonInk.paper
  ctx.lineWidth = 6
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke(new Path2D(symbols[code]))
  ctx.restore()
  ctx.textAlign = 'center'
  ctx.fillStyle = horizonInk.ink
  ctx.font = '600 66px "Horizon Cormorant", Georgia, serif'
  ctx.fillText(title, 500, 510, 900)
  ctx.fillStyle = horizonInk.self
  ctx.font = 'bold 44px "Horizon Inter", Arial, sans-serif'
  words.forEach((word, i) => ctx.fillText(word, 500, (motto ? 712 : 785) + 76 * (i - (words.length - 1) / 2), 900))
  ctx.font = 'italic 500 45px "Horizon Cormorant", Georgia, serif'
  ctx.fillStyle = horizonInk.ink
  if (motto) {
    const lines = ['']
    for (const word of motto.split(' ')) {
      const next = (lines[lines.length - 1] + ' ' + word).trim()
      if (ctx.measureText(next).width > 860) { lines.push(word) }
      else { lines[lines.length - 1] = next }
    }
    lines.forEach((line, i) => ctx.fillText(line, 500, words.length ? 928 + i * 56 : 755 + i * 56, 900))
  }
  ctx.fillStyle = horizonInk.action
  ctx.fillRect(452, 1090, 96, 3)
  ctx.font = 'bold 27px "Horizon Inter", Arial, sans-serif'
  ctx.fillStyle = horizonInk.ink
  ctx.fillText('ARCHETEST', 500, 1150)
}

export function StrengthCard({ reading, title, code }: { reading: Reading; title: string; code: PersonalityTypeCode }) {
  const t = useTranslations('journey')
  const [include, setInclude] = useState([true, true, true, true, false])
  const heading = include[4] ? title : t('resourceTitle')
  const [url, setUrl] = useState('')
  const canvas = useCallback((node: HTMLCanvasElement | null) => {
    if (!node) { return }
    try {
      const ctx = node.getContext('2d')
      if (!ctx) {
        setUrl('')
        return
      }
      paint(ctx, code, heading, reading.strengths.filter((_, i) => include[i]), include[3] ? reading.motto : '')
      setUrl(ctx.canvas.toDataURL('image/png'))
    } catch {
      setUrl('')
    }
  }, [code, heading, include, reading])
  return (
    <Grid templateColumns={{ md: 'minmax(0, 22rem) 1fr' }} gap="6" alignItems="center">
      <Box asChild w="full" borderRadius="xl">
        <canvas
          ref={canvas}
          width={1000}
          height={1200}
          role="img"
          aria-label={[heading, ...[...reading.strengths, reading.motto].filter((_, i) => include[i])].join('. ')}
        />
      </Box>
      <VStack gap="2" align="start">
        <Text mb="2">{t('preview')}</Text>
        {[...reading.strengths, reading.motto, title].map((word, i) => (
          <Box asChild key={word} py="2" cursor="pointer">
            <label>
              <input
                type="checkbox"
                checked={include[i]}
                disabled={i < 4 && include[i] && include.slice(0, 4).filter(Boolean).length === 1}
                onChange={() => setInclude(include.map((flag, k) => k === i ? !flag : flag))}
              />{' '}
              {word}
            </label>
          </Box>
        ))}
        {url
          ? (
            <Button asChild colorPalette="brand" mt="3">
              <a href={url} download="archetest.png">{t('download')}</a>
            </Button>
          )
          : <Text role="status">{t('unavailable')}</Text>}
      </VStack>
    </Grid>
  )
}
