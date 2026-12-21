import { QUESTION_BANK_VERSION } from '../_data/question-bank-version'
import { makeGuideInput } from '../guide/guide-input'
import { buildGuideProfile } from './guide-profile'
import { buildGuideScenes } from './guide-scenes'
import type { ProfileHistorySnapshot } from './profile-history'
import { buildProfileInsights } from './profile-insights'
import { SCORING_VERSION } from './scoring-core'
import { comparableBankVersions } from './session-average'

function readGuide(profile: NonNullable<ProfileHistorySnapshot['profile']>) {
  return buildGuideProfile(makeGuideInput({
    source: 'cumulative',
    date: null,
    bankVersion: QUESTION_BANK_VERSION,
    scoringVersion: SCORING_VERSION,
    scores: profile.normalized,
    relevantCounts: profile.relevantCounts,
    confidence: profile.confidence,
  }))
}

/** Обе точки пересчитаны одним ключом. Состояния и частные отношения не выносим в сводку. */
export function describeQuizChanges(
  earlier: ProfileHistorySnapshot,
  later: ProfileHistorySnapshot,
  versions: number[],
) {
  if (!earlier.profile || !later.profile) { return null }
  if (
    versions.length !== 2 || versions.some((v) => !comparableBankVersions(QUESTION_BANK_VERSION).includes(v))
    || Object.values(later.replacements ?? {}).includes('incompatible')
  ) { return { kind: 'incompatible' } as const }

  const before = readGuide(earlier.profile)
  const after = readGuide(later.profile)
  const previous = buildProfileInsights(before)
  const insight = buildProfileInsights(after).find(({ id }) => !previous.some((row) => row.id === id))
  const chapters = (guide: typeof before) =>
    buildGuideScenes(guide, 'ru', 'self')
      .filter(({ id }) => id !== 'period' && id !== 'relationship')
  const oldChapters = chapters(before)
  const chapter = chapters(after).find(({ id }) => !oldChapters.some((scene) => scene.id === id))
  const rows = after.axes.flatMap(({ code, scope, fact, reason }, index) => {
    const old = before.axes[index].fact
    if (
      scope !== 'general' || !old || !fact || old.answered === null || fact.answered === null
      || old.bankStatus === 'inconsistent' || fact.bankStatus === 'inconsistent'
    ) { return [] }
    return [{ code, before: old.answered, after: fact.answered, old, fact, reason }]
  })
  const growth = rows.filter((row) => row.after > row.before)
    .sort((a, b) =>
      Number(insight?.basis.some(({ code }) => code === b.code) ?? false)
        - Number(insight?.basis.some(({ code }) => code === a.code) ?? false)
      || (b.after - b.before) - (a.after - a.before)
    )[0]
  const score = rows.find(({ code, old, fact, before, after }) =>
    before <= after && old.score !== null && fact.score !== null && old.score !== fact.score
    && old.confidence && old.confidence !== 'insufficient' && fact.confidence && fact.confidence !== 'insufficient'
    && !later.replacements?.[code]
  )
  const pending = rows.find((row) => row.after > 0 && row.reason === 'insufficient' && row !== growth)
  return {
    kind: 'compared',
    growth: growth ? { code: growth.code, before: growth.before, after: growth.after } : null,
    score: score ? { code: score.code, before: score.old.score!, after: score.fact.score! } : null,
    insight: insight ? { id: insight.id, tentative: insight.tentative } : null,
    chapter: chapter ? { id: chapter.id } : null,
    pending: pending ? { code: pending.code, count: pending.after } : null,
  } as const
}
