import { VIEW_CODES } from '../_lib/perspectives'
import { guides } from './axis-guides'
import { pairReading, stepFor } from './guidance'
import { rulesFor } from './interaction-rules'
import { scenes, type Theme } from './interaction-scenes'
import type { Kind, Point, Trait } from './model'

type Code = Point['code']
export interface Insight {
  left: Point
  right: Point
  title: string
  plus: string
  risk: string
  mine: string
  theirs: string
  theme: Theme
  example: string
  extraLeft?: Point
  extraRight?: Point
}
const isTrait = (code: Code): code is Trait => VIEW_CODES.some((c) => c === code)

// Пороги отбора ситуаций редакционные. Баллы не складываются в оценку совместимости.
const salient = 40
export const contrast = 20

function qualifier(point: Point, profile: Point[], lang: string) {
  if (point.code === 'AVD') {
    const extra = profile.find((p) => p.code === 'ALX' && p.score >= salient)
    if (extra) {
      return {
        extra,
        text: lang === 'ru'
          ? 'Если для чувств пока нет слов, начните с факта. «Я всё ещё думаю о том, что произошло».'
          : 'If words for feelings are hard to find, start with a fact. “I’m still thinking about what happened.”',
      }
    }
  }
  if (point.code === 'OBC') {
    const extra = profile.find((p) => p.code === 'PAR' && p.score >= salient)
    if (extra) {
      return {
        extra,
        text: lang === 'ru'
          ? 'Если хочется перепроверить, заранее назовите, на какой проверке остановитесь.'
          : 'If you feel like checking again, agree on a stopping point first.',
      }
    }
  }
  if (point.code === 'DIR') {
    const extra = profile.find((p) => p.code === 'HUM' && p.score >= salient)
    if (extra) {
      return {
        extra,
        text: lang === 'ru'
          ? 'Перед замечанием покажите, что заметили усилия другого.'
          : 'Acknowledge the other person’s effort before giving feedback.',
      }
    }
  }
  return undefined
}

export function analyse(mine: Point[], other: Point[], kind: Kind, lang: string): Insight[] {
  const index = lang === 'ru' ? 0 : 1
  const rules = rulesFor(kind)
  const topics = Object.keys(scenes[kind])
  const candidates: { key: string; priority: number; insight: Insight }[] = []
  function add(
    left: Point,
    right: Point,
    theme: Theme,
    bonus: number,
    copy: Pick<Insight, 'title' | 'plus' | 'risk' | 'mine' | 'theirs'> & { example?: string },
  ) {
    const a = left.score >= salient ? qualifier(left, mine, lang) : undefined
    const b = right.score >= salient ? qualifier(right, other, lang) : undefined
    const insight: Insight = { left, right, theme, ...copy, example: copy.example ?? scenes[kind][theme][index] }
    if (a) {
      insight.mine += ' ' + a.text
      insight.extraLeft = a.extra
    }
    if (b) {
      insight.theirs += ' ' + b.text
      insight.extraRight = b.extra
    }
    const weight = left.code === right.code ? Math.max(left.score, right.score) : Math.min(left.score, right.score)
    const key = [left.code, right.code].sort().join('-')
    candidates.push({ key, priority: weight + bonus - 3 * topics.indexOf(theme), insight })
  }
  for (const left of mine) {
    const guide = guides[left.code]
    if (!guide) { continue }
    for (const right of other) {
      const peer = guides[right.code]
      if (!peer) { continue }
      const same = left.code === right.code
      const weaker = Math.min(left.score, right.score)
      const stronger = Math.max(left.score, right.score)
      const gap = stronger - weaker
      const rule = rules.find(({ axes: [a, b] }) =>
        a === left.code && b === right.code || b === left.code && a === right.code
      )
      if (rule && weaker >= salient) {
        const direct = rule.axes[0] === left.code
        const first = rule.first[index]
        const second = rule.second[index]
        const both = first + ' ' + second
        add(left, right, rule.theme, 24, {
          title: rule.title[index],
          plus: rule.plus[index],
          risk: rule.risk[index],
          mine: same ? both : direct ? first : second,
          theirs: same ? both : direct ? second : first,
          example: rule.example?.[index],
        })
      } else if (same && (weaker >= salient || (gap >= contrast && stronger >= salient))) {
        const shared = weaker >= salient && gap < contrast
        const action = guide.action[index]
        const response = guide.response[index]
        const both = action + ' ' + response
        add(left, right, guide.theme, shared ? 6 : 9, {
          title: guide.title[index],
          plus: guide.benefit[index],
          risk: guide.caution[index],
          mine: shared ? both : left.score > right.score ? action : response,
          theirs: shared ? both : right.score > left.score ? action : response,
        })
      } else if (!same && isTrait(left.code) && isTrait(right.code) && weaker >= salient) {
        const theme = topics.indexOf(guide.theme) < topics.indexOf(peer.theme) ? guide.theme : peer.theme
        const titles = [guide.title[index], peer.title[index]].sort()
        add(left, right, theme, 0, {
          title: titles.join(' · '),
          ...pairReading(left.code, right.code, lang),
          mine: stepFor(left.code, lang),
          theirs: stepFor(right.code, lang),
        })
      }
    }
  }
  candidates.sort((a, b) => b.priority - a.priority || a.key.localeCompare(b.key))
  const result: Insight[] = []
  const seen = new Set<string>()
  for (const { key, insight, priority: insightPriority } of candidates) {
    if (seen.has(key)) { continue }
    // При равных встречных сочетаниях нет основания назначать людям разные роли.
    seen.add(key)
    const reverse = candidates.find((c) => c.key === key && c.insight.left.code !== insight.left.code)
    if (reverse && reverse.priority === insightPriority) { continue }
    result.push(insight)
  }
  return result
}
