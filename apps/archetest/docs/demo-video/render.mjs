import { chromium } from '@playwright/test'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { compose } from './scene.mjs'
import { score } from './score.mjs'

const source = fileURLToPath(new URL('.', import.meta.url))
const output = resolve(source, '../../../../.claude/artifacts/archetest/AT-182/demo')
const theme = resolve(source, '../../src/theme/horizon')
const frames = join(output, 'final-capture')
const capture = readdirSync(frames).filter((name) => name.endsWith('-chromium') && name.startsWith('at061-'))
if (capture.length !== 1) { throw new Error('Нужен один комплект мобильных кадров AT-061') }
const folder = join(frames, capture[0])
const story = JSON.parse(readFileSync(join(source, 'story.json'), 'utf8'))
const seconds = story.at(-1)[0]
const fps = 24
const time = (t) => new Date(t * 1000).toISOString().slice(11, 23).replace('.', ',')
const subtitles = story.slice(0, -1).map(([t, voice, words], i) => {
  if (story[i + 1][0] <= t) { throw new Error('Нарушена последовательность сцен') }
  const label = ['Мира', 'Илья'].includes(voice) ? voice + ' — ' : ''
  return [i + 1, time(t) + ' --> ' + time(story[i + 1][0]), label + words, ''].join('\n')
})
writeFileSync(join(output, 'captions.srt'), subtitles.join('\n'))

function data(path, mime) {
  return 'data:' + mime + ';base64,' + readFileSync(path, 'base64')
}
const images = {
  pair: data(resolve(source, '../../public/horizon/pair.webp'), 'image/webp'),
  logo: data(join(theme, 'identity/logo-ru-night.svg'), 'image/svg+xml'),
}
for (const file of readdirSync(folder).filter((file) => file.endsWith('.png'))) {
  images[basename(file, '.png')] = data(join(folder, file), 'image/png')
}
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.setContent(
    '<style>' + readFileSync(join(theme, 'tokens.css'), 'utf8')
      + '</style><canvas width="1080" height="1920" data-horizon="night"></canvas>',
  )
  await page.evaluate(compose, {
    images,
    story,
    fonts: ['cormorant.woff2', 'Inter-cyrillic-latin.woff2'].map((file) =>
      data(join(theme, 'fonts', file), 'font/woff2')
    ),
  })
  const render = async (t) => Buffer.from(await page.evaluate((time) => window.frame(time), t), 'base64')
  if (process.argv.includes('--proof')) {
    for (const t of [1, 6, 11, 15, 20, 26, 32, 37, 42, 46, 51, 56, 60, 65, 68, 71, 77]) {
      writeFileSync(join(output, 'proof-' + String(t).padStart(2, '0') + '.jpg'), await render(t))
    }
  } else {
    const audio = join(output, 'score.f32')
    writeFileSync(audio, score(seconds))
    const encoder = spawn('ffmpeg', [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-f',
      'image2pipe',
      '-framerate',
      String(fps),
      '-vcodec',
      'mjpeg',
      '-i',
      'pipe:0',
      '-f',
      'f32le',
      '-ar',
      '48000',
      '-ac',
      '2',
      '-i',
      audio,
      '-vf',
      'scale=out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p',
      '-c:v',
      'libx264',
      '-threads',
      '4',
      '-preset',
      'veryfast',
      '-crf',
      '16',
      '-colorspace',
      'bt709',
      '-color_primaries',
      'bt709',
      '-color_trc',
      'bt709',
      '-c:a',
      'aac',
      '-b:a',
      '192k',
      '-movflags',
      '+faststart',
      join(output, 'archetest.mp4'),
    ], { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true })
    const ended = once(encoder, 'exit')
    try {
      for (let i = 0; i < seconds * fps; i++) {
        if (!encoder.stdin.write(await render(i / fps))) { await once(encoder.stdin, 'drain') }
        if (i % (10 * fps) === 0) { console.log(i / fps, 'с') }
      }
    } finally {
      encoder.stdin.end()
    }
    if ((await ended)[0] !== 0) { throw new Error('Ошибка экспорта видео') }
  }
} finally {
  await browser.close()
}
