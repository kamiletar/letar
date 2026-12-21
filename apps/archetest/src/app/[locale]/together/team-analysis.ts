import { analyse, contrast, type Insight } from './interactions'
import type { Point } from './model'
import { type TeamPattern, teamPatterns } from './team-patterns'
import { teamStories } from './team-stories'

export type TeamMember = { id: string; name: string; scores: Point[] }

interface Analysis {
  patterns: TeamPattern[]
  contributions: { member: TeamMember; point: Point; title: string; action: string; phrase: string }[]
  shared: { points: Point[]; title: string; plus: string; risk: string; step: string } | null
  pairs: { left: TeamMember; right: TeamMember; insight: Insight }[]
}

// Редакционный порог для предложения, который используется и в парном разборе.
const salient = 40

type Profile = { member: TeamMember; scores: Map<Point['code'], Point> }
type Language = 0 | 1

function contribution(profile: Profile, peers: Profile[], language: Language): Analysis['contributions'] {
  const candidates = teamStories.flatMap((story) => {
    const point = profile.scores.get(story.code)
    if (!point || point.score < salient) { return [] }

    // Пропуск у коллеги не подтверждает отрыв. Измеренный ноль участвует в сравнении.
    const leads = peers.every(({ scores }) => {
      const peer = scores.get(point.code)
      return peer && point.score - peer.score >= contrast
    })
    return [{ point, story, leads }]
  })
  candidates.sort((a, b) => Number(b.leads) - Number(a.leads) || b.point.score - a.point.score)
  const strongest = candidates[0]
  if (!strongest) { return [] }

  const { point, story } = strongest
  return [{
    member: profile.member,
    point,
    title: story.title[language],
    action: story.action[language],
    phrase: story.phrase[language],
  }]
}

function pairReading(profiles: Profile[], language: Language): Analysis['shared'] {
  let strongest: Analysis['shared'] = null
  let weight = -Infinity
  for (const { code, shared } of teamStories) {
    if (!shared) { continue }
    const points = profiles.flatMap(({ scores }) => {
      const point = scores.get(code)
      return point && point.score >= salient ? [point] : []
    })
    if (points.length !== profiles.length) { continue }

    // Один высокий балл не повышает приоритет сюжета, общего для всего состава.
    const weakest = Math.min(...points.map(({ score }) => score))
    if (weakest <= weight) { continue }
    weight = weakest
    strongest = {
      points,
      title: shared.title[language],
      plus: shared.plus[language],
      risk: shared.risk[language],
      step: shared.step[language],
    }
  }
  return strongest
}

export function analyseTeam(members: TeamMember[], lang: string): Analysis {
  if (members.length < 2) { return { contributions: [], shared: null, patterns: [], pairs: [] } }

  const language = lang === 'ru' ? 0 : 1
  const profiles = members.map((member): Profile => ({
    member,
    scores: new Map(
      member.scores.filter(({ score }) => Number.isFinite(score) && score >= 0 && score <= 100)
        .map((point) => [point.code, point]),
    ),
  }))
  const contributions = profiles.length >= 3
    ? profiles.flatMap((profile) => contribution(profile, profiles.filter((peer) => peer !== profile), language))
    : []
  const patterns = teamPatterns(members, lang)
  const shared = profiles.length === 2
    ? pairReading(profiles, language)
    : patterns.find((p) => p.kind === 'shared') ?? null
  const covered = new Set(patterns.map(({ code }) => code))
  if (shared) { covered.add(shared.points[0].code) }
  const pairs = profiles.flatMap((left, i) =>
    profiles.slice(i + 1).flatMap((right) => {
      const insights = analyse([...left.scores.values()], [...right.scores.values()], 'work', lang)
      // Если сюжет уже разобран для команды, сначала покажем взаимодействие разных черт.
      const top = insights[0]
      const insight = top && top.left.code === top.right.code && covered.has(top.left.code)
        ? insights.find((row) => row.left.code !== row.right.code) ?? top
        : top
      return insight ? [{ left: left.member, right: right.member, insight }] : []
    })
  )

  return { contributions, shared, patterns, pairs }
}
