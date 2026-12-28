import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const fonts = {
  Regular: 'b85c38ecea8a7cfb39c24e395a4007474fa5a4fc864f6ee33309eb4948d232d5',
  Bold: 'c976e4b1b99edc88775377fcc21692ca4bfa46b6d6ca6522bfda505b28ff9d6a',
}
const prefixes = {
  'aira-web': ['v'],
  'animatrona-landing': ['animatrona-v', 'animatrona-folder-player-v'],
  'kami-key-the-landing': ['kami-key-the-v'],
}

export function resources(name) {
  if (name === 'pravda') {
    return Object.entries(fonts).map(([style, hash]) => ({
      url: 'https://raw.githubusercontent.com/googlefonts/noto-fonts/main/hinted/ttf/NotoSans/NotoSans-' + style
        + '.ttf',
      hash,
    }))
  }
  if (!prefixes[name]) { return [] }
  const base = 'https://api.github.com/repos/kamiletar/'
  if (name === 'aira-web') { return [{ url: base + 'aira/releases/latest' }] }
  return [1, 2, 3].map((page) => ({
    url: base + 'letar/releases?per_page=100&page=' + page,
  }))
}

export async function snapshot(name, dir, cache) {
  const responses = {}
  const warnings = []
  const missing = new Set(prefixes[name] ?? [])
  for (const { url, hash } of resources(name)) {
    mkdirSync(cache, { recursive: true })
    const file = join(cache, hash ?? createHash('sha256').update(url).digest('hex'))
    const fresh = existsSync(file) && (hash || Date.now() - statSync(file).mtimeMs < 3600000)
    let bytes
    if (fresh) { bytes = readFileSync(file) }
    else {
      const response = await fetch(url, {
        headers: { 'user-agent': 'letar-local-build' },
        redirect: hash ? 'follow' : 'error',
        signal: AbortSignal.timeout(30000),
      })
      if (!response.ok) { throw Error('HTTP ' + response.status + ' ' + url) }
      bytes = Buffer.from(await response.arrayBuffer())
    }
    if (hash) {
      if (createHash('sha256').update(bytes).digest('hex') !== hash) { throw Error('Изменился шрифт ' + url) }
    }
    if (!fresh) {
      const tmp = file + '.' + process.pid
      writeFileSync(tmp, bytes)
      renameSync(tmp, file)
    }
    responses[url] = bytes.toString('base64')
    if (!hash) {
      const data = [JSON.parse(bytes.toString())].flat()
      for (const prefix of missing) {
        if (data.some((r) => !r.draft && !r.prerelease && r.tag_name.startsWith(prefix))) { missing.delete(prefix) }
      }
      if (data.length < 100) { break }
    }
  }
  if (Object.keys(responses).length) { writeFileSync(join(dir, 'responses.json'), JSON.stringify(responses)) }
  for (const prefix of missing) { warnings.push('Нет опубликованного релиза ' + prefix + ' в снимке GitHub') }
  return warnings
}
