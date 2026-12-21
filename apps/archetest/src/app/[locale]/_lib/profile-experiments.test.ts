import { describe, expect, it } from 'vitest'
import { experiments } from './profile-experiments'
import { CHOICE_INSIGHT, PAUSE_INSIGHT, SOLITUDE_INSIGHT } from './profile-insights'

const insightIds = [SOLITUDE_INSIGHT.id, PAUSE_INSIGHT.id, CHOICE_INSIGHT.id]

describe('Личные эксперименты', () => {
  it.each(['ru', 'en'] as const)('для %s даёт каждой сцене пять отдельных коротких строк', (locale) => {
    expect(Object.keys(experiments[locale]).sort()).toEqual([...insightIds].sort())

    const lines = insightIds.flatMap((id) => {
      const experiment = experiments[locale][id]
      expect(Object.keys(experiment).sort()).toEqual(['benefit', 'effort', 'environment', 'skill', 'stop'])
      return Object.values(experiment)
    })

    expect(new Set(lines).size).toBe(lines.length)
    for (const line of lines) {
      expect(line).toMatch(/^\S[^\r\n?]*\S$/u)
    }
  })
})
