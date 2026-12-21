import {
  ALL_SCALE_CODES,
  DARK_TRIAD_CODES,
  LIGHT_TRIAD_CODES,
  type PersonalityTypeCode,
  STATE_CODES,
} from '../_data/personality-types'
import type { InstructionScope } from './instruction-store'
import { canPreviewScale, getProfileScale } from './profile-sections'
import { bankCoverage, confidenceFromCount, getScaleLevel, type ScaleConfidence } from './scoring-core'

type GuideValues<T> = Readonly<Partial<Record<PersonalityTypeCode, T>>>

export interface GuideAuthorWords {
  topic: string
  audience: 'self' | InstructionScope['audience']
  revision: number
  text: string
}

export interface GuideProfileInput {
  source: InstructionScope['source']
  date: string | null
  bankVersion: number
  scoringVersion: number
  /** Разрешённые владельцем оси. Пустой список закрывает весь профиль. */
  visibleCodes: readonly PersonalityTypeCode[]
  scores: GuideValues<number>
  relevantCounts?: GuideValues<number> | null
  confidence?: GuideValues<ScaleConfidence> | null
  bank?: { version: number; totalRelevantByScale: GuideValues<number> }
  /** Только явно выбранные редакции владельца, отдельно от результатов. */
  authorWords?: readonly GuideAuthorWords[]
}

type GuideScope = 'general' | 'private-period' | 'specific-relationship'
type GuideBankStatus = 'partial' | 'exhausted' | 'different-bank' | 'unknown' | 'inconsistent'
type GuideReason = 'hidden' | 'missing' | 'zero' | 'insufficient' | 'below-threshold' | 'inconsistent' | null

interface GuideFact {
  score: number | null
  answered: number | null
  confidence: ScaleConfidence | null
  total: number | null
  coverage: number | null
  bankStatus: GuideBankStatus
}

export interface GuideAxis {
  code: PersonalityTypeCode
  role: 'light-triad' | 'dark-triad' | 'standalone'
  /** Состояния годятся только для личной заметки о периоде; привязанность — для одной безопасной связи за полгода. */
  scope: GuideScope
  fact: GuideFact | null
  /** Основание для осторожной гипотезы о теме шкалы. Конкретный эпизод из суммы ответов не следует. */
  hypothesis: { code: PersonalityTypeCode; scope: GuideScope } | null
  reason: GuideReason
}

export interface GuideProfile {
  provenance: Pick<GuideProfileInput, 'source' | 'date' | 'bankVersion' | 'scoringVersion'> & { rulesVersion: number }
  axes: readonly GuideAxis[]
  authorWords: readonly GuideAuthorWords[]
}

function scopeOf(code: PersonalityTypeCode): GuideScope {
  if (STATE_CODES.includes(code)) { return 'private-period' }
  if (code === 'AAX' || code === 'AAV') { return 'specific-relationship' }
  return 'general'
}

function roleOf(code: PersonalityTypeCode): GuideAxis['role'] {
  if (LIGHT_TRIAD_CODES.includes(code)) { return 'light-triad' }
  if (DARK_TRIAD_CODES.includes(code)) { return 'dark-triad' }
  return 'standalone'
}

function validCount(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null
}

function coverageOf(
  input: GuideProfileInput,
  code: PersonalityTypeCode,
  answered: number | null,
): Pick<GuideFact, 'total' | 'coverage' | 'bankStatus'> {
  const bank = input.bank
  if (bank && bank.version !== input.bankVersion) {
    return {
      total: null,
      coverage: null,
      bankStatus: 'different-bank',
    }
  }
  const total = validCount(bank?.totalRelevantByScale[code])
  if (total === null || answered === null) { return { total, coverage: null, bankStatus: 'unknown' } }
  if (answered > total) { return { total, coverage: null, bankStatus: 'inconsistent' } }
  return {
    total,
    coverage: total === 0 ? null : bankCoverage(answered, total),
    bankStatus: answered === total ? 'exhausted' : 'partial',
  }
}

const confidenceLevels: readonly ScaleConfidence[] = ['insufficient', 'low', 'moderate', 'high']

function reasonOf(fact: GuideFact): GuideReason {
  if (fact.bankStatus === 'inconsistent') { return 'inconsistent' }
  if (fact.score === null) { return 'missing' }
  if (fact.score === 0) { return 'zero' }
  if (!fact.confidence || fact.confidence === 'insufficient') { return 'insufficient' }
  const level = getScaleLevel(fact.score)
  return level === 'high' || level === 'extreme' ? null : 'below-threshold'
}

/** Только для владельца. Отдельный порог для черновика не снимает ограничения публикации. */
export function hasPersonalSuggestion(axis: GuideAxis) {
  if (axis.hypothesis) { return true }
  const { fact, reason } = axis
  if (reason !== 'insufficient' || !fact || !canPreviewScale(fact) || fact.score === null) { return false }
  const level = getScaleLevel(fact.score)
  return level === 'high' || level === 'extreme'
}

function readAxis(input: GuideProfileInput, code: PersonalityTypeCode): GuideAxis {
  const scope = scopeOf(code)
  const base = { code, role: roleOf(code), scope }
  if (!input.visibleCodes.includes(code)) { return { ...base, fact: null, hypothesis: null, reason: 'hidden' } }

  const scale = getProfileScale(code, input.scores, input.relevantCounts, input.confidence)
  const answered = validCount(scale.answered)
  // В старом снимке без счётчика можно показать сохранённый ненулевой балл как факт.
  const score = input.relevantCounts && answered === null ? null : scale.score
  const maximum = answered !== null ? confidenceLevels.indexOf(confidenceFromCount(answered)) : -1
  const reported = scale.confidence ? confidenceLevels.indexOf(scale.confidence) : -1
  const confidence = confidenceLevels[Math.min(maximum, reported)] ?? null
  const fact = { score, answered, confidence, ...coverageOf(input, code, answered) }
  const reason = reasonOf(fact)
  return { ...base, fact, reason, hypothesis: reason === null ? { code, scope } : null }
}

/** Личная карта по разрешённым входам; фильтры радара и выбор ведущей черты в контракт не входят. */
export function buildGuideProfile(input: GuideProfileInput): GuideProfile {
  const { source, date, bankVersion, scoringVersion } = input
  return {
    provenance: { source, date, bankVersion, scoringVersion, rulesVersion: 1 },
    axes: ALL_SCALE_CODES.map((code) => readAxis(input, code)),
    authorWords: (input.authorWords ?? []).map(({ topic, audience, revision, text }) => ({
      topic,
      audience,
      revision,
      text,
    })),
  }
}

/** Локальное сравнение зависимостей фрагмента. Представление содержит личные данные и не предназначено для экспорта. */
export function guideBasisSignature(
  profile: GuideProfile,
  codes: readonly PersonalityTypeCode[],
  author?: Pick<GuideAuthorWords, 'topic' | 'audience'>,
): string {
  const axes = profile.axes.filter(({ code }) => codes.includes(code))
  const { source, rulesVersion, bankVersion, scoringVersion, date } = profile.provenance
  const period = axes.some(({ scope, fact }) => scope === 'private-period' && fact !== null) ? date : null
  const provenance = axes.length ? [source, rulesVersion, bankVersion, scoringVersion, period] : null
  const words = author
    ? profile.authorWords.filter(({ topic, audience }) => topic === author.topic && audience === author.audience)
    : []
  return JSON.stringify([provenance, axes, words])
}
