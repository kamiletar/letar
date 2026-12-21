import {
  DARK_TRIAD_CODES,
  formatArchetypeName,
  getPersonalityType,
  LIGHT_TRIAD_CODES,
  type PersonalityTypeCode,
  STATE_CODES,
} from '../_data/personality-types'
import type { GuideChapter } from './guide-book'
import type { GuideAuthorWords, GuideAxis } from './guide-profile'
import { SCENE_COPY } from './guide-scenes-copy'
import { formatProfilePercent } from './profile-sections'
import type { AlbumGraphic, DraftFrame } from './social-album'

export const GUIDE_SERIES = ['identity', 'agreements', 'strength', 'portrait'] as const
export type GuideSeries = typeof GUIDE_SERIES[number]
export const GUIDE_FRAME_LIMIT = 250

export const GUIDE_SERIES_NAMES = {
  ru: {
    identity: 'Вот такой я',
    agreements: 'Как со мной договориться',
    strength: 'Сильная сторона и её цена',
    portrait: 'Мой портрет',
  },
  en: {
    identity: 'This is me',
    agreements: 'How to reach an agreement with me',
    strength: 'A strength and what it costs',
    portrait: 'My portrait',
  },
} satisfies Record<'ru' | 'en', Record<GuideSeries, string>>

const publicTopics = [
  'quiet',
  'focus',
  'conversation',
  'decision',
  'trust',
  'contribution',
  'boundaries',
  'pause',
] as const
type PublicTopic = typeof publicTopics[number]

function isPublicChapter(chapter: GuideChapter): chapter is GuideChapter & { id: PublicTopic } {
  return publicTopics.some((topic) => topic === chapter.id) && !chapter.authorText && chapter.basis.length > 0
    && chapter.basis.every(({ scope }) => scope === 'general')
}

function fitCard(...candidates: string[]) {
  return candidates.map((text) => text.trim()).find((text) => text.length > 0 && text.length <= GUIDE_FRAME_LIMIT) ?? ''
}

export function buildGuideAlbums(
  chapters: readonly GuideChapter[],
  locale: string,
  audience: GuideAuthorWords['audience'],
): Record<GuideSeries, DraftFrame[]> {
  const language = locale === 'ru' ? 'ru' : 'en'
  const publicChapters = chapters.filter(isPublicChapter)
  const make = (series: GuideSeries) =>
    publicChapters.flatMap((chapter): DraftFrame[] => {
      const copy = SCENE_COPY[language][chapter.id]
      const action = fitCard(chapter.action, ...(chapter.actionParts ?? []))
      const observation = fitCard(chapter.observation, ...(chapter.observationParts ?? []))
      const request = copy[audience] ?? copy.self
      const texts = {
        identity: fitCard([observation, action].filter(Boolean).join(' '), action, observation),
        agreements: fitCard(request + ' ' + action, request, action),
        strength: fitCard(copy.strength + ' ' + copy.risk, copy.strength, observation),
        portrait: fitCard(copy.risk + ' ' + action, copy.risk + ' ' + observation, action, observation),
      }
      const text = texts[series]
      if (!text) { return [] }
      return [{ id: `guide-${chapter.id}`, heading: copy.title, text, included: true }]
    })
  return {
    identity: make('identity'),
    agreements: make('agreements'),
    strength: make('strength'),
    portrait: make('portrait'),
  }
}

function graphicValue(axis: GuideAxis, locale: string): AlbumGraphic['rows'][number] | undefined {
  const { code, fact } = axis
  if (axis.scope !== 'general' || STATE_CODES.includes(code) || code === 'AAX' || code === 'AAV') { return }
  if (
    !fact || fact.score === null || !Number.isFinite(fact.score) || fact.score < 0 || fact.score > 100
    || (fact.answered ?? 0) < 5 || !fact.confidence || fact.confidence === 'insufficient'
  ) { return }
  return {
    code,
    label: formatArchetypeName(getPersonalityType(code), locale === 'ru'),
    value: fact.score,
    percent: formatProfilePercent(fact.score, locale),
  }
}

/** В графику передаются только разрешённые подписи и измеренные значения. */
export function guideAlbumGraphics(
  chapters: readonly GuideChapter[],
  locale: string,
  graphicAxes?: readonly GuideAxis[],
) {
  const ru = locale === 'ru'
  const axes = new Map<PersonalityTypeCode, AlbumGraphic['rows'][number]>()
  for (const axis of graphicAxes ?? chapters.filter(isPublicChapter).flatMap(({ basis }) => basis)) {
    const value = graphicValue(axis, locale)
    if (value) { axes.set(axis.code, value) }
  }
  const values = [...axes.values()]
  const perCard = 4
  const scales = Array.from({ length: Math.ceil(values.length / perCard) }, (_, index): DraftFrame => ({
    id: `scales-${index + 1}`,
    included: true,
    heading: ru ? 'Шкалы профиля' : 'Profile scales',
    text: '',
    graphic: { kind: 'scales', rows: values.slice(index * perCard, (index + 1) * perCard) },
  }))
  const triadValues = [...LIGHT_TRIAD_CODES, ...DARK_TRIAD_CODES].flatMap((code) => {
    const value = axes.get(code)
    return value ? [value] : []
  })
  const triads: DraftFrame | undefined = triadValues.length === 6
    ? {
      id: 'triads',
      included: true,
      heading: ru ? 'Светлая и тёмная триады' : 'Light and dark triads',
      text: '',
      graphic: {
        kind: 'triads',
        rows: triadValues,
        groups: ru ? ['Светлая триада', 'Тёмная триада'] : ['Light triad', 'Dark triad'],
      },
    }
    : undefined
  return { scales, triads }
}
