import type { Locale } from '@/i18n/routing'
import type { GuideAuthorWords, GuideAxis, GuideProfile } from './guide-profile'
import { buildGuideScenes, type GuideScene } from './guide-scenes'
import { GUIDE_TOPICS } from './guide-topics'

export interface GuideChapter extends GuideScene {
  basis: GuideAxis[]
  tentative: boolean
}
/** Для графиков автор может включить и невысокие баллы. Скрытые и переписанные темы не попадают в эту проекцию. */
export function guideGraphicAxes(profile: GuideProfile, hidden: readonly string[], chapters: readonly GuideChapter[]) {
  const blocked = new Set(
    [...hidden, ...chapters.filter((ch) => ch.authorText).map((ch) => ch.id)].flatMap((id) => GUIDE_TOPICS[id] ?? []),
  )
  return profile.axes.filter((axis) =>
    axis.scope === 'general' && !blocked.has(axis.code) && typeof axis.fact?.score === 'number'
    && (axis.fact.answered ?? 0) >= 5
    && axis.reason !== 'inconsistent'
  )
}

export interface GuideBook {
  summary: string
  chapters: GuideChapter[]
  provenance: GuideProfile['provenance']
  emptyReason: string | null
}

const order = [
  'quiet',
  'focus',
  'conversation',
  'decision',
  'trust',
  'contribution',
  'boundaries',
  'pause',
  'relationship',
  'period',
]

/** Сначала исключаем скрытые основания, чтобы они не попали в соседнюю сцену и короткий текст. */
export function composeGuide(
  profile: GuideProfile,
  lang: Locale,
  audience: GuideAuthorWords['audience'],
  hidden: readonly string[] = [],
): GuideBook {
  const excluded = new Set(hidden.flatMap((id) => GUIDE_TOPICS[id] ?? []))
  const axes = profile.axes.filter((axis) => !excluded.has(axis.code))
  const scenes = buildGuideScenes({ ...profile, axes }, lang, audience)
  const chapters = scenes.filter((scene) => !hidden.includes(scene.id)).sort((a, b) =>
    order.indexOf(a.id) - order.indexOf(b.id)
  ).map((scene) => {
    const basis = axes.filter((axis) => scene.codes.includes(axis.code))
    return { ...scene, basis, tentative: basis.some((axis) => axis.fact?.confidence === 'low') }
  })
  const general = chapters.filter((ch) => ch.id !== 'period' && ch.id !== 'relationship')
  const author = general.find((ch) => ch.authorText)
  const first = author ?? general[0]
  const other = general.find((ch) => ch !== first && ch.codes.length > 1) ?? general.find((ch) => ch !== first)
  // Не режем фразу на середине и не переносим в портрет сведения о состоянии или конкретной связи.
  const lines = [
    first?.authorText || first?.observation,
    other?.authorText || other?.request || (first?.authorText ? '' : first?.request),
  ]
  const summary = Array.from(new Set(lines.filter(Boolean))).join(' ')
  const ru = lang === 'ru'
  const emptyReason = chapters.length ? null : hidden.length
    ? (ru ? 'Темы скрыты. Их можно вернуть в редакторе.' : 'Topics are hidden. Restore them in the editor.')
    : axes.some((a) => a.fact?.answered && a.fact.answered >= 5)
    ? (ru
      ? 'В этих ответах пока нет достаточно выраженного сочетания для подсказки. Сами результаты доступны на карте.'
      : 'These answers do not suggest a clear pattern yet. Your results are still on the chart.')
    : (ru
      ? 'Для первой подсказки нужно хотя бы пять ответов по одной теме. Пока можно посмотреть, что уже есть на карте.'
      : 'A first suggestion needs at least five answers on one scale. Your chart shows the results so far.')
  return { summary, chapters, provenance: profile.provenance, emptyReason }
}
