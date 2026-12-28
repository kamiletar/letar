/** Только относительные пути. Эти ожидания применимы и к дереву SAF. */
export function nestedSeason(omitSix = false) {
  const episodes = Array.from({ length: 12 }, (_, i) => {
    const number = i + 1
    const stem = 'Пример - ' + String(number).padStart(2, '0') + ' [1080p AVC AAC]'
    return {
      number,
      video: stem + '.mkv',
      audio: 'RUS Sound [IVI]/' + stem + '.IVI.mka',
      signs: omitSix && number === 6 ? null : 'RUS Sound [IVI]/надписи/' + stem + '.signs.ass',
      group: 'IVI',
      type: 'signs',
      language: 'ru',
    }
  })
  return { episodes, files: episodes.flatMap((e) => [e.video, e.audio, ...(e.signs ? [e.signs] : [])]) }
}

const episodes = ['Сезон S01E01', 'Сезон S01E02', 'Сезон S01E03'].map((stem, i) => {
  const n = '0' + (i + 1)
  return {
    number: i + 1,
    video: stem + '.mkv',
    studioA: 'Audio/Studio A/' + (i === 0 ? '01v2' : n) + '.mka',
    studioB: i === 0 ? 'Audio/Studio B/01.mka' : i === 1 ? null : 'ambiguous',
    full: 'Subs/Full/' + n + '.ass',
    signs: 'Subs/Signs/' + n + '.signs.ass',
  }
})
export const studioSeason = {
  episodes,
  files: [
    ...episodes.flatMap((e) => [e.video, e.studioA, e.full, e.signs]),
    'Audio/Studio B/01.mka',
    'Audio/Studio B/03.mka',
    'Audio/Studio B/копия/03.mka',
    'Audio/Studio A/S02E01.mka',
    'Fonts/Пример.ttf',
    'OP01.mkv',
    'SP01.mkv',
  ],
}
