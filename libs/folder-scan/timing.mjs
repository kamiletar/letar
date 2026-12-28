import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { header } from './ass-header.mjs'
import { assBoundary, compareTiming, referenceFrame } from './src/fixtures/timing.ts'

mkdirSync('.claude/artifacts', { recursive: true })
const root = mkdtempSync('.claude/artifacts/ass-')
console.log(root)
function event(start, end, body) {
  return 'Dialogue: 0,' + assBoundary(start) + ',' + assBoundary(end) + ',Default,,0,0,0,,' + body + '\n'
}
for (const rate of ['24000/1001', '25', '30', '60', 'vfr']) {
  const base = join(root, rate.replace('/', '-'))
  const select = rate === 'vfr' ? ",select='if(lt(t,1),not(mod(n,2)),1)'" : ''
  const graph = 'color=black:s=640x360:r=' + (rate === 'vfr' ? 60 : rate) + ':d=3' + select
    + ",drawtext=text='%{n}':fontsize=28:fontcolor=white:x=20:y=20[bg];"
    + 'color=blue:s=80x40:r=60:d=3,drawbox=x=38:y=0:w=4:h=40:c=white:t=fill[box];'
    + "[bg][box]overlay=x='60+200*min(t,2)':y=160:shortest=1"
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    graph,
    '-fps_mode',
    'vfr',
    '-c:v',
    'libx264',
    base + '.mkv',
  ])
  const probe = execFileSync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'frame=best_effort_timestamp_time',
    '-of',
    'json',
    base + '.mkv',
  ])
  const times = JSON.parse(probe).frames.map((f) => Math.round(Number(f.best_effort_timestamp_time) * 1000))
  const frames = times.map((ms, i) => ({ i, ms, ...referenceFrame(ms) }))
  writeFileSync(base + '.json', JSON.stringify(frames, null, 2))
  const lines = event(0, 3000, '{\\an5\\move(100,180,500,180,0,2000)\\t(0,2000,\\fscx140)}+')
    + event(80, 160, '{\\pos(260,50)}Вспышка') + event(0, 3000, '{\\an2\\pos(320,335)}Диалог')
    + frames.map(({ ms, x }, i) => event(ms, times[i + 1] ?? 3000, '{\\an5\\pos(' + x + ',220)}|')).join('')
  writeFileSync(base + '.ass', header + lines)
  console.log(rate, times.length, compareTiming(times, times.map((ms) => referenceFrame(250 * Math.floor(ms / 250)))))
}
