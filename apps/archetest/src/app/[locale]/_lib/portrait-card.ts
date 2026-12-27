import { horizonInk as ink } from '@/theme/horizon/graphics'
import { albumWidth as width } from './social-album'
import { linesFor, panorama } from './social-album-render'

// На холст передаём только проверенный текст. Размер растёт вместе с числом строк.
export async function renderPortraitCard(title: string, entries: readonly { label: string; text: string }[]) {
  await Promise.all([
    document.fonts.load('600 70px "Horizon Cormorant"'),
    document.fonts.load('550 36px "Horizon Inter"'),
  ])
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) { throw new Error('Холст недоступен') }
  const body = '550 38px "Horizon Inter", sans-serif'
  const heading = '600 76px "Horizon Cormorant", serif'
  const left = 80
  const measure = width - left * 2
  ctx.font = heading
  const titles = linesFor(ctx, title, measure)
  ctx.font = body
  const sections = entries.map(({ label, text }) => ({ label, rows: linesFor(ctx, text, measure) }))
  const textHeight = 80 + titles.length * 82 + sections.reduce((sum, item) => sum + 113 + item.rows.length * 54, 0)
  canvas.width = width
  canvas.height = Math.max(820, textHeight + 316)
  ctx.fillStyle = ink.sky
  ctx.fillRect(0, 0, width, canvas.height)
  ctx.save()
  ctx.translate(0, canvas.height - 1080)
  ctx.beginPath()
  ctx.rect(0, 720, width, 360)
  ctx.clip()
  panorama(ctx, 0, 'square')
  ctx.restore()
  const fade = ctx.createLinearGradient(0, canvas.height - 360, 0, canvas.height - 192)
  fade.addColorStop(0, ink.sky)
  fade.addColorStop(1, ink.sky + '00')
  ctx.fillStyle = fade
  ctx.fillRect(0, canvas.height - 360, width, 168)
  ctx.textBaseline = 'top'
  ctx.font = heading
  ctx.fillStyle = ink.paper
  let y = 66
  for (const titleLine of titles) {
    ctx.fillText(titleLine, left, y)
    y += 82
  }
  for (const { label, rows } of sections) {
    y += 44
    ctx.fillStyle = ink.star
    ctx.font = '550 32px "Horizon Inter", sans-serif'
    ctx.fillText(label, left, y)
    y += 58
    ctx.fillStyle = ink.paper
    ctx.font = body
    for (const row of rows) {
      ctx.fillText(row, left, y)
      y += 54
    }
    y += 11
  }
  const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!png) { throw new Error('Не удалось создать PNG') }
  return new File([png], 'my-card.png', { type: 'image/png' })
}
