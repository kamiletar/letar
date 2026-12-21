import { describe, expect, it } from 'vitest'
import { getCharacterReading } from '../_data/character-readings'
import { getLeadingCharacterTraits } from './profile-sections'
import { albumFrames, makeAlbum, moveFrame } from './social-album'

describe('Серия «Вот такой я»', () => {
  it.each(['ru', 'en'])('берёт только разрешённое наблюдение и общий адрес (%s)', (locale) => {
    const scores = { OBC: 66, DPR: 99, ASD: 84, PAR: 0, SZD: 100 }
    const counts = { OBC: 10, DPR: 10, ASD: 10, PAR: 3, SZD: 0 }
    const [first] = getLeadingCharacterTraits(scores, counts).leaders
    const frames = albumFrames(makeAlbum(first.code, locale), locale)
    expect(frames).toHaveLength(5)
    expect(frames[1].text).toBe(getCharacterReading('OBC', locale)?.motto)
    expect(frames.at(-1)?.text).toBe(
      locale === 'ru'
        ? 'Теперь ты знаешь обо мне немного больше. А что мне стоит знать о тебе?'
        : 'Now you know a little more about me. What should I know about you?',
    )
    expect(frames.at(-1)?.address).toBe(locale === 'ru' ? 'archetest.letar.best' : 'archetest.letar.best/en')
    expect(JSON.stringify(frames)).not.toMatch(/OBC|PAR|DPR|ASD|SZD|66|84|99|%|profile|invite|token/)
  })

  it('при нуле, пропуске и чувствительных данных не приписывает черту', () => {
    const zero = getLeadingCharacterTraits({ PAR: 0 }, { PAR: 8 })
    const missing = getLeadingCharacterTraits({ PAR: 50 }, { PAR: 0 })
    expect(zero.onlyZeros).toBe(true)
    expect(missing.onlyZeros).toBe(false)
    const neutral = makeAlbum(undefined, 'ru')
    for (
      const code of [zero.leaders[0]?.code, missing.leaders[0]?.code, 'DPR', 'BOR', 'MAC', 'NAR', 'INA', 'SAD'] as const
    ) {
      expect(makeAlbum(code, 'ru')).toEqual(neutral)
    }
    expect(albumFrames(neutral).map((frame) => frame.id)).toEqual(['cover', 'request', 'question'])
  })

  it('не переносит удалённый текст и адрес, перенумеровывает только выбранные кадры', () => {
    const draft = makeAlbum('SZD', 'ru').map((frame) => ({
      ...frame,
      included: ['request', 'scene'].includes(frame.id),
    }))
    const reordered = moveFrame(draft, 'request', -1)
    const frames = albumFrames(reordered)
    expect(frames.map((frame) => [frame.id, frame.fileName])).toEqual([['request', '01.png'], ['scene', '02.png']])
    expect(frames.every((frame) => !frame.address)).toBe(true)
    expect(albumFrames(draft)[0].id).toBe('scene')
    const single = albumFrames(reordered.filter((frame) => frame.id === 'scene'))
    expect(single).toEqual([{ ...frames[1], fileName: '01.png' }])
  })
})
