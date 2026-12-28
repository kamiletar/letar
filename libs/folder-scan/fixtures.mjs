import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { header } from './ass-header.mjs'
import { nestedSeason, studioSeason } from './src/fixtures/season.ts'

const parent = '.claude/artifacts'
mkdirSync(parent, { recursive: true })
const root = mkdtempSync(join(parent, 'player-'))
console.log(root)
function create(folder, name) {
  const path = join(root, folder, name)
  mkdirSync(dirname(path), { recursive: true })
  return path
}
for (
  const [folder, season] of Object.entries({
    studio: studioSeason,
    nested: nestedSeason(),
    missing: nestedSeason(true),
  })
) {
  for (const name of season.files) { writeFileSync(create(folder, name), '') }
}
function render(name, args) {
  execFileSync('ffmpeg', ['-v', 'error', '-n', '-f', 'lavfi', ...args, create('phone', name)], { stdio: 'inherit' })
}
const tone = (hz, seconds) => ['-i', 'sine=frequency=' + hz + ':duration=' + seconds + ':sample_rate=48000']
for (const n of ['01', '02']) {
  const base = 'Тест - ' + n
  render(base + '.mkv', [
    '-i',
    "color=black:s=640x360:r=24000/1001:d=8,drawtext=text='" + n
    + "  %{pts}':fontsize=28:fontcolor=white:x=20:y=30,drawtext=text='XXXXXXXX':fontsize=24:fontcolor=blue:x=40+50*t:y=160",
    ...(n === '01' ? ['-f', 'lavfi', ...tone(220, 8), '-c:a', 'aac'] : []),
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
  ])
  for (const [studio, hz] of [['A', 880], ['B', 440]]) {
    render('Audio/Studio ' + studio + '/' + base + '.mka', [
      ...tone(hz, n === '02' && studio === 'A' ? 6 : 8),
      '-c:a',
      'aac',
    ])
  }
  writeFileSync(
    create('phone', 'Audio/Studio A/надписи/' + base + '.signs.ass'),
    String.raw`${header}Dialogue: 0,0:00:00.00,0:00:08.00,Default,,0,0,0,,{\move(40,130,440,130)}Надпись
`,
  )
}
