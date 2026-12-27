import { horizonInk as ink } from '@/theme/horizon/graphics'
import { computeHexagramGeometry } from './hexagram-geometry'
import { type AlbumFormat, type albumFrames, albumWidth as width, layouts } from './social-album'
const margin = 108
type Context = CanvasRenderingContext2D
type Frame = ReturnType<typeof albumFrames>[number]

function disc(ctx: Context, x: number, y: number, r: number, fill: string) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 2 * Math.PI)
  ctx.fill()
}

// Каждое окно рисует свой фрагмент общего неба, орбиты и хребтов. Большой холст для всей ленты не нужен.
export function panorama(ctx: Context, start: number, format: AlbumFormat) {
  const { height, horizon } = layouts[format]
  const sky = ctx.createLinearGradient(0, 0, 0, horizon)
  sky.addColorStop(0, ink.sky)
  sky.addColorStop(0.62, ink.ink)
  sky.addColorStop(0.86, ink.muted)
  sky.addColorStop(1, ink.star)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
  const glow = ctx.createRadialGradient(735 - start, horizon, 0, 735 - start, horizon, 235)
  glow.addColorStop(0, ink.paper)
  glow.addColorStop(0.28, ink.star)
  glow.addColorStop(1, ink.star + '00')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)
  disc(ctx, 735 - start, horizon - 54, 46, ink.paper)
  for (let i = 0; i < 190; i++) {
    const t = i + start
    const x = width * (0.5 + Math.sin(t * 100.35) * 0.49)
    const y = horizon * (0.44 + Math.cos(t * 19.17) * 0.43)
    disc(ctx, x, y, i % 13 === 0 ? 2.5 : 1.3, i % 7 === 0 ? ink.star + 'b8' : ink.paper + '5c')
  }
  const orbit = (x: number) => horizon - 122 + Math.sin(x / 330) * 48
  ctx.beginPath()
  for (let x = 0; x <= width; x += 3) { ctx.lineTo(x, orbit(start + x)) }
  ctx.strokeStyle = ink.star
  ctx.lineWidth = 2
  ctx.stroke()
  for (const x of [190, 475, 830]) {
    disc(ctx, x, orbit(start + x), x === 475 ? 8 : 5, ink.paper)
  }
  // Дальний план ловит закат, ближние склоны остаются в тени.
  const ranges = [ink.action + '69', ink.muted + 'aa', ink.self + 'cc', ink.ink + 'bf', ink.sky]
  ranges.forEach((color, i) => {
    ctx.beginPath()
    ctx.moveTo(0, height)
    for (let x = 0; x <= width; x += 3) {
      const t = start + x + i * 418
      const ridge = 53 * Math.sin(t / 206) + 25 * Math.sin(t / 91) + 9 * Math.cos(t / 31) + 4 * Math.sin(t / 10)
        + 3 * Math.cos(t)
      ctx.lineTo(x, horizon - 20 + i * 39 + ridge)
    }
    ctx.lineTo(width, height)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  })
}

// Переносим и длинные непрерывные строки. Ничего не обрезаем при экспорте.
export function linesFor(ctx: Context, text: string, maxWidth: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word
    if (ctx.measureText(next).width <= maxWidth) {
      line = next
      continue
    }
    if (line) { lines.push(line) }
    line = ''
    for (const char of word) {
      if (ctx.measureText(line + char).width > maxWidth) {
        lines.push(line)
        line = ''
      }
      line += char
    }
  }
  if (line) { lines.push(line) }
  return lines
}

function drawText(ctx: Context, frame: Frame, format: AlbumFormat, right: number) {
  const { top, bottom, size } = layouts[format]
  let from = top + 132
  const to = bottom - (frame.address ? 84 : 0)
  const lineWidth = width - margin - right
  ctx.fillStyle = ink.paper
  ctx.textBaseline = 'middle'
  if (frame.heading) {
    ctx.font = '650 64px "Horizon Cormorant"'
    const heading = linesFor(ctx, frame.heading, lineWidth)
    heading.forEach((line, i) => ctx.fillText(line, margin, from + 32 + i * 68))
    from += heading.length * 68 + 24
  }
  if (frame.graphic) {
    drawGraphic(ctx, frame.graphic, from, to, lineWidth)
    return
  }
  const minimum = frame.heading ? 40 : 48
  for (let font = frame.heading ? Math.min(size, 78) : size; font >= minimum; font -= 2) {
    ctx.font = '600 ' + font + 'px "Horizon Cormorant"'
    let lines = linesFor(ctx, frame.text, lineWidth)
    const step = font * 1.1
    if (lines.length * step > to - from) { continue }
    // Подбираем более ровный набор без висячего слова на обложке.
    for (let limit = lineWidth - 32; limit >= lineWidth * 0.7; limit -= 32) {
      const shorter = linesFor(ctx, frame.text, limit)
      if (shorter.length !== lines.length || shorter.join(' ') !== frame.text) { break }
      lines = shorter
    }
    const y = (from + to - (lines.length - 1) * step) / 2
    lines.forEach((line, index) => ctx.fillText(line, margin, y + index * step))
    if (frame.address) {
      ctx.font = '550 42px "Horizon Inter"'
      ctx.fillStyle = ink.star
      ctx.fillText(frame.address, margin, to + 39)
    }
    return
  }
  throw new RangeError()
}

function drawGraphic(
  ctx: Context,
  graphic: NonNullable<Frame['graphic']>,
  top: number,
  bottom: number,
  lineWidth: number,
) {
  ctx.font = '550 33px "Horizon Inter"'
  if (graphic.kind === 'scales') {
    const step = Math.min(110, (bottom - top) / graphic.rows.length)
    for (const [index, { label, value, percent }] of graphic.rows.entries()) {
      const y = top + index * step
      ctx.fillStyle = ink.paper
      const lines = linesFor(ctx, label, lineWidth - 124)
      lines.forEach((line, i) => ctx.fillText(line, margin, y + 14 + 32 * i))
      ctx.textAlign = 'right'
      ctx.fillText(percent, margin + lineWidth, y + 14)
      ctx.textAlign = 'left'
      ctx.fillStyle = ink.muted
      ctx.fillRect(margin, y + step - 18, lineWidth, 3)
      disc(ctx, margin + lineWidth * value / 100, y + step - 16, 9, ink.nightSelf)
    }
    return
  }

  // Обе колонки начинают строки на одной высоте. Подписи могут занимать две строки.
  const columnWidth = lineWidth / 2
  const rowFont = '550 31px "Horizon Inter"'
  ctx.font = rowFont
  const labels = graphic.rows.map(({ label, percent }) => linesFor(ctx, label + ' · ' + percent, columnWidth - 22))
  const offsets = [0]
  for (let row = 0; row < 3; row++) {
    offsets.push(offsets[row] + Math.max(labels[row].length, labels[row + 3].length) * 35 + 12)
  }
  const size = Math.min(320, bottom - top - 60 - offsets[3])
  if (size < 74) { throw new RangeError() }
  const geometry = computeHexagramGeometry(
    Object.fromEntries(graphic.rows.map(({ code, value }) => [code, value])),
    size,
  )
  const x = margin + (lineWidth - size) / 2
  const columns = [geometry.light, geometry.dark]
  const colors = [ink.nightSelf, ink.star]
  ctx.save()
  ctx.translate(x, top)
  ctx.lineWidth = 2
  for (const radius of [geometry.maxRadius / 2, geometry.maxRadius]) {
    ctx.beginPath()
    ctx.arc(geometry.center.x, geometry.center.y, radius, 0, Math.PI * 2)
    ctx.strokeStyle = ink.muted
    ctx.stroke()
  }
  columns.forEach((vertices, index) => {
    ctx.beginPath()
    for (const [i, vertex] of vertices.entries()) {
      const point = vertex.value === 0 ? geometry.center : vertex.point
      if (i === 0) { ctx.moveTo(point.x, point.y) }
      else { ctx.lineTo(point.x, point.y) }
    }
    ctx.closePath()
    ctx.fillStyle = colors[index] + '35'
    ctx.fill()
    ctx.strokeStyle = colors[index]
    ctx.lineWidth = 4
    ctx.setLineDash(index === 0 ? [] : [8, 6])
    ctx.stroke()
  })
  ctx.restore()

  columns.forEach((_, index) => {
    const columnX = margin + index * columnWidth
    ctx.font = '600 33px "Horizon Inter"'
    ctx.fillStyle = colors[index]
    ctx.fillText(graphic.groups?.[index] ?? '', columnX, top + size + 19)
    ctx.fillStyle = ink.paper
    ctx.font = rowFont
    labels.slice(index * 3, index * 3 + 3).forEach((lines, row) => {
      lines.forEach((line, i) => ctx.fillText(line, columnX, top + size + 65 + offsets[row] + i * 35))
    })
  })
}

export async function loadAlbumAssets() {
  const mark = new Image()
  mark.src = new URL('../../../theme/horizon/identity/mark-night.svg', import.meta.url).href
  await Promise.all([
    mark.decode(),
    document.fonts.load('600 100px "Horizon Cormorant"'),
    document.fonts.load('550 42px "Horizon Inter"'),
  ])
  return mark
}

export function drawCaption(
  ctx: Context,
  mark: HTMLImageElement,
  frame: Frame,
  count: number,
  format: AlbumFormat,
  right = margin,
) {
  const { top } = layouts[format]
  ctx.drawImage(mark, margin - 6, top, 96, 96)
  if (count > 1) {
    ctx.font = '550 38px "Horizon Inter"'
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'right'
    ctx.fillStyle = ink.star
    ctx.fillText(frame.fileName.slice(0, 2) + '   /   ' + String(count).padStart(2, '0'), width - right, top + 48)
    ctx.textAlign = 'left'
  }
  drawText(ctx, frame, format, right)
}

export async function renderAlbum(frames: Frame[], format: AlbumFormat, signal: AbortSignal) {
  const mark = await loadAlbumAssets()
  const { height } = layouts[format]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) { throw new Error() }
  const files: File[] = []
  for (const [index, frame] of frames.entries()) {
    signal.throwIfAborted()
    panorama(ctx, index * width, format)
    drawCaption(ctx, mark, frame, frames.length, format)
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!png) { throw new Error() }
    files.push(new File([png], frame.fileName, { type: 'image/png' }))
  }
  return files
}

export async function saveAlbum(files: File[], signal: AbortSignal) {
  const [{ zipSync }, entries] = await Promise.all([
    import('fflate'),
    Promise.all(files.map(async (file) => [file.name, new Uint8Array(await file.arrayBuffer())] as const)),
  ])
  signal.throwIfAborted()
  const zip = zipSync(Object.fromEntries(entries), { level: 0 })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([new Uint8Array(zip)], { type: 'application/zip' }))
  link.download = 'archetest.zip'
  const revoke = () => URL.revokeObjectURL(link.href)
  signal.addEventListener('abort', revoke, { once: true })
  link.click()
  setTimeout(() => {
    signal.removeEventListener('abort', revoke)
    revoke()
  }, 30000)
}
