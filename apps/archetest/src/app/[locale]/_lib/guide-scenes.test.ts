import { describe, expect, it } from 'vitest'
import { ALL_SCALE_CODES, type PersonalityTypeCode } from '../_data/personality-types'
import { buildGuideProfile, type GuideAuthorWords } from './guide-profile'
import { buildGuideScenes } from './guide-scenes'
import { GUIDE_TOPICS } from './guide-topics'
import { BANK_SCORING_DATA } from './scoring-core'

function profile(codes: readonly PersonalityTypeCode[], count = 15, authorWords: GuideAuthorWords[] = []) {
  return buildGuideProfile({
    source: 'session',
    date: null,
    bankVersion: 4,
    scoringVersion: 2,
    visibleCodes: codes,
    scores: Object.fromEntries(codes.map((code) => [code, 80])),
    bank: { version: 4, totalRelevantByScale: BANK_SCORING_DATA.totalRelevantByScale },
    relevantCounts: Object.fromEntries(
      codes.map((code) => [code, Math.min(count, BANK_SCORING_DATA.totalRelevantByScale[code]!)]),
    ),
    authorWords,
  })
}

describe.each(['ru', 'en'] as const)('личные сцены (%s)', (lang) => {
  it('охватывает все оси по темам и оставляет пустой профиль пустым', () => {
    expect(new Set(Object.values(GUIDE_TOPICS).flat())).toEqual(new Set(ALL_SCALE_CODES))
    expect(buildGuideScenes(profile([]), lang, 'self')).toEqual([])
    const scenes = buildGuideScenes(profile(ALL_SCALE_CODES), lang, 'self')
    expect(new Set(scenes.flatMap((s) => s.codes))).toEqual(new Set(ALL_SCALE_CODES))
    expect(scenes.length).toBeLessThan(ALL_SCALE_CODES.length / 2)
    for (const { title, observation, strength, risk, action, request, reply } of scenes) {
      for (const field of [title, observation, strength, risk, action, request, reply]) {
        expect(field.trim()).not.toBe('')
      }
    }
  })

  it.each(ALL_SCALE_CODES)('снятие основания %s меняет только связанные сцены', (code) => {
    const original = buildGuideScenes(profile(ALL_SCALE_CODES), lang, 'self')
    const other = buildGuideScenes(profile(ALL_SCALE_CODES.filter((c) => c !== code)), lang, 'self')
    for (const scene of original) {
      const next = other.find((s) => s.id === scene.id)
      if (scene.codes.includes(code)) {
        expect(next?.codes ?? []).not.toContain(code)
        expect(next?.action).not.toBe(scene.action)
      } else {
        expect(next).toEqual(scene)
      }
    }
  })

  it('различает общение после уединения, подготовку, внимание и импульс', () => {
    const conversation = (codes: PersonalityTypeCode[]) =>
      buildGuideScenes(profile(codes), lang, 'self').find((s) => s.id === 'conversation')!
    const combined = conversation(['SZD', 'ASD', 'INA', 'HYI'])
    expect(combined.codes).toEqual(expect.arrayContaining(['SZD', 'ASD', 'INA', 'HYI']))
    for (const code of combined.codes) {
      expect(conversation(combined.codes.filter((c) => c !== code)).action).not.toBe(combined.action)
    }
    expect(combined.observation).not.toMatch(/я перебиваю|I interrupt|от скуки|when I get bored/i)
    const quiet = buildGuideScenes(profile(['SZD']), lang, 'close')[0]!
    const pause = buildGuideScenes(profile(['AVD', 'ALX']), lang, 'close')[0]!
    const focus = buildGuideScenes(profile(['HIS', 'SZT']), lang, 'close')[0]!
    expect(new Set([quiet.action, pause.action, focus.action]).size).toBe(3)
    expect(pause.reply).toMatch(lang === 'ru' ? /оба/ : /both/)
  })

  it('различает свободу выбора, доверие, форму помощи и влияние на решение', () => {
    const action = (...codes: PersonalityTypeCode[]) => buildGuideScenes(profile(codes), lang, 'close')[0]!.action
    expect(action('KAN', 'FAI')).toMatch(lang === 'ru' ? /договорённость сорвётся/ : /agreement falls through/)
    expect(action('KAN')).not.toMatch(lang === 'ru' ? /договорённость сорвётся/ : /agreement falls through/)
    expect(action('HUM', 'MAC')).toMatch(lang === 'ru' ? /собственный интерес/ : /own interest/)
    expect(action('HUM')).not.toMatch(lang === 'ru' ? /собственный интерес/ : /own interest/)
    expect(action('KAN', 'MAC')).toMatch(lang === 'ru' ? /без моего предложения/ : /without my proposal/)
    expect(action('NAR')).not.toBe(action('ANT'))
  })

  it('уточняет совет после порога и отдельно от состава шкал учитывает адресата', () => {
    const scenes = (count: number) => buildGuideScenes(profile(['ASD'], count), lang, 'work')
    expect(scenes(3)).toHaveLength(0)
    expect(scenes(9)[0]!.observation).not.toBe(scenes(15)[0]!.observation)
    const requests = (['self', 'close', 'work'] as const).map((a) =>
      buildGuideScenes(profile(['INA']), lang, a)[0]!.request
    )
    expect(new Set(requests).size).toBe(3)
  })

  it('даёт разные бережные наблюдения по коротким шкалам при пяти ответах и при исчерпании банка', () => {
    for (const count of [5, 10]) {
      const observations = (['INA', 'HYI', 'AAX', 'AAV'] as const).map((code) =>
        buildGuideScenes(profile([code], count), lang, 'self')[0]!.observation
      )
      expect(new Set(observations).size).toBe(4)
    }
    expect(buildGuideScenes(profile(['SZD', 'HYI'], 5), lang, 'self').find((s) => s.id === 'conversation')?.action)
      .toMatch(lang === 'ru' ? /после тихого вечера/ : /after a quiet evening/)
  })

  it('сохраняет раздельность выбранной связи и личной заметки о периоде', () => {
    const limited = profile(['BAR', 'DPR', 'AAX', 'AAV'])
    expect(buildGuideScenes(limited, lang, 'work')).toEqual([])
    expect(buildGuideScenes(limited, lang, 'close')).toEqual([])
    expect(buildGuideScenes(limited, lang, 'self').map((s) => s.id)).toEqual(['relationship', 'period'])
  })

  it('оставляет выбранные авторские слова только в своей теме и редакции', () => {
    const words = (text: string, revision: number): GuideAuthorWords => ({
      topic: 'quiet',
      text,
      revision,
      audience: 'self',
    })
    const first = words('Я напишу другу.', 1)
    const next = words('Я пойду гулять.', 2)
    const withWords = profile(['SZD'], 15, [next, first])
    expect(buildGuideScenes(profile(['SZD'], 15, [first]), lang, 'self')[0]?.authorText).toBe(first.text)
    expect(buildGuideScenes(withWords, lang, 'self')[0]?.authorText).toBe(next.text)
    expect(buildGuideScenes(withWords, lang, 'work')[0]?.authorText).toBeUndefined()
    expect(JSON.stringify(buildGuideScenes(withWords, lang, 'self'))).not.toContain(first.text)
    const note = buildGuideScenes(profile([], 0, [next]), lang, 'self')[0]!
    expect(note.authorText).toBe(next.text)
    expect(note.codes).toEqual([])
  })
})
