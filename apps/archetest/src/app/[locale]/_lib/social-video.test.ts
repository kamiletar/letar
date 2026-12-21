import { describe, expect, it } from 'vitest'
import { albumFrames, makeAlbum, moveFrame } from './social-album'
import { videoMoment, videoTimeline } from './social-video'

describe('Видео из выбранной серии', () => {
  it.each(['ru', 'en'])('показывает только оставленные фразы в авторском порядке (%s)', (locale) => {
    const draft = moveFrame(makeAlbum('PAR', locale), 'request', -1)
    const frames = albumFrames(
      draft.map((frame) => ({
        ...frame,
        included: ['scene', 'request'].includes(frame.id),
        text: frame.id === 'request' ? 'Мои слова' : frame.text,
      })),
      locale,
    )
    const timeline = videoTimeline(frames)
    expect(timeline.map(({ frame }) => frame)).toEqual(frames)
    expect(timeline[0].frame.text).toBe('Мои слова')
    expect(JSON.stringify(timeline)).not.toMatch(/archetest|PAR|question|profile/)
    expect(timeline[1].start).toBe(timeline[0].end)
    expect(timeline[1].end - timeline[1].start).toBeGreaterThan(timeline[0].end)
    const last = videoTimeline(albumFrames(makeAlbum('PAR', locale), locale)).at(-1)!
    expect(last.frame.address).toBe(locale === 'ru' ? 'archetest.letar.best' : 'archetest.letar.best/en')
  })

  it('двигает пейзаж только в обычном режиме, без наложения реплик', () => {
    const scenes = videoTimeline(albumFrames(makeAlbum(undefined, 'ru')))
    const cut = scenes[0].end
    expect(videoMoment(scenes, 0, true)).toEqual({ index: 0, opacity: 1, offset: 0 })
    expect(videoMoment(scenes, cut, true)).toMatchObject({ index: 1, opacity: 0 })
    expect(videoMoment(scenes, cut, true).offset).toBeGreaterThan(0)
    expect(videoMoment(scenes, cut, false)).toEqual({ index: 1, opacity: 1, offset: 0 })
    expect(videoMoment(scenes, scenes.at(-1)!.end, true)).toMatchObject({ index: 2, opacity: 1 })
  })
})
