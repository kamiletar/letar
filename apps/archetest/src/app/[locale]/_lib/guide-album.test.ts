import { describe, expect, it } from 'vitest'
import { buildGuideAlbums, GUIDE_FRAME_LIMIT, GUIDE_SERIES, guideAlbumGraphics } from './guide-album'
import { composeGuide } from './guide-book'
import { buildGuideProfile } from './guide-profile'
import { albumFrames } from './social-album'

const scores = {
  SZD: 79,
  OBC: 74,
  HUM: 68,
  KAN: 87,
  FAI: 67,
  MAC: 82,
  NAR: 76,
  ANT: 91,
  BAR: 93,
  AAX: 94,
} as const

function chapters(locale: 'ru' | 'en', hidden: string[] = []) {
  const codes = Object.keys(scores) as (keyof typeof scores)[]
  return composeGuide(
    buildGuideProfile({
      visibleCodes: codes,
      scores,
      relevantCounts: Object.fromEntries(codes.map((code) => [code, 16])),
      source: 'cumulative',
      bankVersion: 4,
      scoringVersion: 2,
      date: '2026-12-18',
      authorWords: [
        { topic: 'period', audience: 'self', revision: 1, text: 'Частное состояние PER7' },
        { topic: 'relationship', audience: 'self', revision: 1, text: 'Личные отношения REL7' },
      ],
    }),
    locale,
    'self',
    hidden,
  ).chapters
}

describe('Карточки инструкции', () => {
  it.each(['ru', 'en'] as const)('собирает четыре разные серии только из разрешённых тем · %s', (locale) => {
    const input = chapters(locale)
    const drafts = buildGuideAlbums(input, locale, 'self')
    expect(Object.keys(drafts)).toEqual(GUIDE_SERIES)
    const texts = GUIDE_SERIES.map((id) => {
      const frames = albumFrames(drafts[id], locale)
      expect(frames).toHaveLength(4)
      expect(frames.every((frame) => frame.heading && frame.text.length >= 20)).toBe(true)
      expect(frames.every(({ text }) => text.length <= GUIDE_FRAME_LIMIT)).toBe(true)
      expect(JSON.stringify(frames)).not.toMatch(/QUE7|PER7|REL7|BAR|AAX|2026-12|"graphic"/)
      return frames.map(({ text }) => text).join(' ')
    })
    expect(new Set(texts).size).toBe(4)
    expect(buildGuideAlbums(input, locale, 'work').agreements).not.toEqual(drafts.agreements)
    expect(buildGuideAlbums(chapters(locale, ['quiet']), locale, 'self').identity).toHaveLength(3)
  })

  it('сохраняет один самостоятельный кадр при одной теме и не заполняет пустой альбом', () => {
    const single = chapters('ru').filter(({ id }) => id === 'quiet')
    expect(buildGuideAlbums(single, 'ru', 'close').agreements[0].text).toContain('Если')
    expect(buildGuideAlbums(single, 'ru', 'close').agreements).toHaveLength(1)
    expect(
      buildGuideAlbums(single.map((chapter) => ({ ...chapter, authorText: 'Личная запись QUE7' })), 'ru', 'close')
        .agreements,
    ).toHaveLength(0)
    expect(buildGuideAlbums([], 'ru', 'close').identity).toHaveLength(0)
  })

  it('меняет совет внутри одной темы, когда меняется шкала или возникает сочетание', () => {
    const draft = (...visibleCodes: ('PAR' | 'OBC')[]) => {
      const book = composeGuide(
        buildGuideProfile({
          visibleCodes,
          scores: { PAR: 76, OBC: 82 },
          relevantCounts: { PAR: 16, OBC: 19 },
          source: 'cumulative',
          bankVersion: 4,
          scoringVersion: 2,
          date: null,
        }),
        'ru',
        'self',
      )
      return buildGuideAlbums(book.chapters, 'ru', 'self').identity[0]
    }
    const par = draft('PAR')
    const obc = draft('OBC')
    const both = draft('PAR', 'OBC')
    expect(par.heading).toBe(obc.heading)
    expect(par.text).toContain('как понял предложение')
    expect(obc.text).toContain('какая проверка будет достаточной')
    expect(both.text).toContain('сверить спорную деталь')
    expect(new Set([par.text, obc.text, both.text]).size).toBe(3)
  })

  it('выбирает цельную реплику из длинной главы и сохраняет условие и право отказа', () => {
    const [chapter] = chapters('ru')
    const phrase = 'Если у тебя есть время, я могу предложить обсудить один вопрос. От предложения можно отказаться.'
    const overflowing = (chapter.action + ' ').repeat(6)
    const [frame] = buildGuideAlbums(
      [{
        ...chapter,
        observation: overflowing,
        observationParts: [],
        action: overflowing + phrase,
        actionParts: [phrase],
      }],
      'ru',
      'self',
    ).identity
    expect(frame.text).toBe(phrase)
  })

  it('открывает только допустимые измеренные шкалы и полные триады, когда их добавляют явно', () => {
    const { scales, triads } = guideAlbumGraphics(chapters('ru'), 'ru')
    expect(scales.flatMap(({ graphic }) => graphic?.rows.map(({ value }) => value))).not.toContain(93)
    expect(scales.flatMap(({ graphic }) => graphic?.rows.map(({ value }) => value))).not.toContain(94)
    expect(triads?.graphic?.rows).toHaveLength(6)
    expect(guideAlbumGraphics(chapters('ru', ['trust']), 'ru').triads).toBeUndefined()
  })

  it('принимает разрешённый измеренный ноль в триаде и исключает пропуск, скрытую тему и приватную ось', () => {
    const current = chapters('en')
    const graphicAxes = current.flatMap(({ basis }) => basis).map((axis) => {
      if (axis.code !== 'HUM' || !axis.fact) { return axis }
      return { ...axis, fact: { ...axis.fact, score: 0 }, hypothesis: null, reason: 'zero' as const }
    })
    const { scales, triads } = guideAlbumGraphics(current, 'en', graphicAxes)
    expect(triads?.graphic?.rows).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'HUM', value: 0 })]))
    expect(scales.flatMap(({ graphic }) => graphic?.rows.map(({ code }) => code))).not.toContain('BAR')
    expect(guideAlbumGraphics(current, 'en', graphicAxes.filter(({ code }) => code !== 'HUM')).triads).toBeUndefined()
    expect(guideAlbumGraphics(current, 'en', []).scales).toEqual([])
  })
})
